/*************************************************************************
 * IQ Guru (IQ ගුරු) — Deadlock-Free Auth, Full Trilingual Landing,
 *                     Auto Referral Claim & Asia/Colombo Daily Sync
 * File: js/auth.js
 *************************************************************************/

import {
  sb,
  escapeHtml,
  getStrictRedirectUri,
  createOAuthCsrfIntent,
  scrubUrlParameters,
  checkAuthRateLimit,
  recordAuthFailure,
  clearAuthFailures,
  consumePendingSecurityAlert
} from './security-supabase.js';

import { EXAM_OPTIONS, getExamLabel } from './data.js';
import { t } from './i18n.js';

import {
  appState,
  uiState,
  appHooks,
  resetSessionState,
  getUtmData,
  getPendingReferralCode,
  claimReferralCode,
  fetchUserExamAttempts,
  fetchLiveLeaderboard,
  showToast,
  openModal,
  closeModal,
  fetchTopicsCatalog,
  renderAppFooter
} from './state-utils.js';

function getColomboTodayStr() {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Colombo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date());
  } catch (e) {
    return new Date().toISOString().slice(0, 10);
  }
}

/*************************************************************************
 * 1. DEADLOCK-FREE SUPABASE AUTH BOOTSTRAP & SESSION SYNC
 *************************************************************************/
let authListenerBound = false;

export async function initSupabaseAuth() {
  try {
    const securityAlert = consumePendingSecurityAlert();
    if (securityAlert) {
      showToast(securityAlert, 'error', 5500);
    }

    const { data: { session }, error } = await sb.auth.getSession();
    scrubUrlParameters(['code', 'state', 'ref', 'invite'], true);

    if (error) {
      console.error('Session bootstrap error:', error);
    }

    if (session) {
      await handleSignedInSession(session);
    } else {
      appState.authLoading = false;
      appState.session = null;
      appHooks.renderApp();
    }

    if (!authListenerBound) {
      authListenerBound = true;
      sb.auth.onAuthStateChange((event, newSession) => {
        if (event === 'SIGNED_IN' && newSession) {
          scrubUrlParameters(['code', 'state', 'ref', 'invite'], true);
          if (newSession.user.id !== appState.lastSyncedUid) {
            setTimeout(() => {
              handleSignedInSession(newSession);
            }, 0);
          } else {
            appState.session = newSession;
          }
        } else if (event === 'TOKEN_REFRESHED' && newSession) {
          appState.session = newSession;
        } else if (event === 'SIGNED_OUT') {
          resetSessionState();
          appHooks.renderApp();
        }
      });
    }
  } catch (err) {
    console.error('Auth bootstrap failed:', err);
    appState.authLoading = false;
    appHooks.renderApp();
  }
}

export async function handleSignedInSession(session, { force = false } = {}) {
  if (!session?.user?.id) return;
  const uid = session.user.id;

  if (appState.isSyncingProfile && !force) return;
  if (!force && appState.lastSyncedUid === uid && appState.user.id === uid) {
    appState.session = session;
    appState.authLoading = false;
    appHooks.renderApp();
    return;
  }

  appState.isSyncingProfile = true;
  appState.session = session;
  appState.authLoading = true;
  appHooks.renderApp();

  const email = session.user.email || '';
  const metaName = session.user.user_metadata?.nickname
    || session.user.user_metadata?.full_name
    || email.split('@')[0]
    || 'Student_SL';

  const metaExam = EXAM_OPTIONS.includes(session.user.user_metadata?.target_exam)
    ? session.user.user_metadata.target_exam
    : 'General IQ';

  let shouldAutoClaimRef = '';

  try {
    let { data: profile, error: profErr } = await sb
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();

    if (profErr) {
      console.error('Profile fetch error:', profErr);
      showToast(`Profile error: ${profErr.message}`, 'error', 4500);
    }

    if (!profile && !profErr) {
      const utm = getUtmData();
      const { data: inserted, error: upsertErr } = await sb
        .from('profiles')
        .upsert({
          id: uid,
          nickname: metaName.slice(0, 32),
          target_exam: metaExam,
          utm_source: utm.source,
          utm_campaign: utm.campaign
        }, { onConflict: 'id' })
        .select('*')
        .maybeSingle();

      if (upsertErr) {
        console.error('Profile fallback upsert error:', upsertErr);
        showToast(`Account setup failed: ${upsertErr.message}`, 'error', 4500);
      }
      profile = inserted || {};
    } else if (profile && (!profile.utm_source || profile.utm_source === 'Direct')) {
      const utm = getUtmData();
      if (utm.source && utm.source !== 'Direct') {
        sb.from('profiles')
          .update({ utm_source: utm.source, utm_campaign: utm.campaign })
          .eq('id', uid)
          .then(() => {});
      }
    }

    profile = profile || {};

    const now = new Date();
    const expiresAt = profile.plan_expires_at ? new Date(profile.plan_expires_at) : null;
    const isActivePro = profile.role === 'admin'
      || (profile.plan_status === 'pro' && (!expiresAt || expiresAt > now));

    let computedPlan = isActivePro ? 'pro' : 'free';

    if (!isActivePro) {
      const { data: mySlips } = await sb
        .from('payment_slips')
        .select('id, status')
        .eq('user_id', uid)
        .eq('status', 'pending')
        .limit(1);

      if (mySlips && mySlips.length > 0) {
        computedPlan = 'pending';
      }
    }

    const colomboToday = getColomboTodayStr();
    const safeExam = EXAM_OPTIONS.includes(profile.target_exam) ? profile.target_exam : 'General IQ';

    appState.user = {
      id: uid,
      email,
      phone: profile.phone || '',
      nickname: profile.nickname || metaName,
      targetExam: safeExam,
      xp: Number(profile.xp_points) || 0,
      streak: Number(profile.streak_days) || 0,
      plan: computedPlan,
      planLabel: profile.plan_label || (isActivePro ? 'PRO Active' : 'Free Account'),
      planExpiresAt: profile.plan_expires_at || null,
      role: profile.role || 'user',
      referralCode: profile.referral_code || '',
      referredBy: profile.referred_by || null,
      referralCount: Number(profile.referral_count) || 0,
      hasPaidPro: Boolean(profile.has_paid_pro || profile.role === 'admin'),
      referralRewarded: Boolean(profile.referral_rewarded),
      lastDailyDate: profile.last_daily_date || null,
      dailyChallengeDone: profile.last_daily_date === colomboToday
    };

    appState.lastSyncedUid = uid;

    // Check if an incoming referral code is waiting to be claimed automatically
    const pendingRef = getPendingReferralCode();
    if (pendingRef && !appState.user.referredBy && !appState.user.hasPaidPro && pendingRef !== appState.user.referralCode) {
      shouldAutoClaimRef = pendingRef;
      }

    const tasks = [
      fetchTopicsCatalog(),
      fetchUserExamAttempts(uid),
      fetchLiveLeaderboard(uiState.rankFilter)
    ];
    if (appState.user.role === 'admin' && typeof appHooks.syncAdminData === 'function') {
      tasks.push(appHooks.syncAdminData(false));
    }
    await Promise.all(tasks);
  } catch (err) {
    console.error('Data sync error:', err);
    showToast('Sync error. Please refresh the page.', 'error', 4500);
  } finally {
    appState.isSyncingProfile = false;
    appState.authLoading = false;
    appHooks.renderApp();

    if (shouldAutoClaimRef) {
      setTimeout(() => {
        claimReferralCode(shouldAutoClaimRef, { silent: false });
      }, 300);
    }
  }
}

/*************************************************************************
 * 2. AUTH ACTIONS (GOOGLE OAUTH, EMAIL SIGN IN/UP, LOGOUT)
 *************************************************************************/
export async function handleGoogleLogin() {
  try {
    const strictRedirectUri = getStrictRedirectUri();
    createOAuthCsrfIntent();
    showToast(t('google_redirecting'), 'info', 2500);

    const { error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: strictRedirectUri,
        queryParams: {
          prompt: 'select_account'
        }
      }
    });
    if (error) throw error;
  } catch (err) {
    console.error('Google OAuth error:', err);
    showToast(t('err_auth_failed'), 'error', 4000);
  }
}

export async function handleEmailAuth(e) {
  if (e) e.preventDefault();

  const rate = checkAuthRateLimit();
  if (!rate.allowed) {
    showToast(t('err_rate_limit', { sec: rate.waitSec }), 'error', 4000);
    return;
  }

  const email = (document.getElementById('auth-email')?.value || '').trim();
  const password = (document.getElementById('auth-password')?.value || '').trim();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showToast(t('err_email_invalid'), 'error');
    return;
  }
  if (uiState.authMode === 'signup' && password.length < 8) {
    showToast(t('err_pw_8'), 'error');
    return;
  }
  if (password.length < 6) {
    showToast(t('err_pw_6'), 'error');
    return;
  }

  const btn = document.getElementById('auth-submit-btn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = '...';
  }

  try {
    if (uiState.authMode === 'signup') {
      const nickname = ((document.getElementById('auth-nickname')?.value || '').trim() || email.split('@')[0]).slice(0, 32);
      const examSelect = document.getElementById('auth-exam')?.value;
      const targetExam = EXAM_OPTIONS.includes(examSelect) ? examSelect : 'General IQ';
      const { data: isAvail } = await sb.rpc('check_nickname_available', { p_nickname: nickname });
      if (isAvail === false) {
        showToast('මෙම Nickname එක දැනටමත් භාවිතයේ ඇත. කරුණාකර වෙනත් නමක් යොදන්න.', 'error', 4000);
        if (btn) {
          btn.disabled = false;
          btn.textContent = t('signup_btn');
        }
        return;
      }
      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: getStrictRedirectUri(),
          data: { nickname, target_exam: targetExam }
        }
      });
      if (error) throw error;

      clearAuthFailures();
      if (data?.session) {
        showToast(t('auth_created', { name: nickname }), 'success');
      } else {
        showToast(t('auth_confirm_email'), 'gold', 6000);
        uiState.authMode = 'signin';
        appHooks.renderApp();
      }
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
      clearAuthFailures();
      showToast(t('auth_signed_in'), 'success');
    }
  } catch (err) {
    console.error('Email auth error:', err);
    recordAuthFailure();
    showToast(t('err_auth_failed'), 'error', 4000);
    if (btn) {
      btn.disabled = false;
      btn.textContent = uiState.authMode === 'signup' ? t('signup_btn') : t('signin_btn');
    }
  }
}

export function setAuthMode(mode) {
  uiState.authMode = mode === 'signup' ? 'signup' : 'signin';
  appHooks.renderApp();
}

export function togglePasswordVisibility() {
  uiState.showPassword = !uiState.showPassword;
  const input = document.getElementById('auth-password');
  const eye = document.getElementById('pw-eye-icon');
  if (input) input.type = uiState.showPassword ? 'text' : 'password';
  if (eye) eye.textContent = uiState.showPassword ? '🙈' : '👁️';
}

export function handleLogout() {
  openModal(`
    <div class="p-6 text-center">
      <div class="text-3xl mb-2">👋</div>
      <h3 class="text-base font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('logout_confirm_title'))}</h3>
      <p class="text-xs text-slate-600 dark:text-slate-300 mt-1.5">${escapeHtml(t('logout_confirm_sub'))}</p>
      <div class="flex gap-2.5 mt-5">
        <button onclick="closeModal()" class="flex-1 surface-subtle text-slate-700 dark:text-slate-200 text-xs font-bold py-3 rounded-xl">${escapeHtml(t('cancel'))}</button>
        <button onclick="confirmLogoutNow()" class="flex-1 bg-red-600 hover:bg-red-500 text-white text-xs font-extrabold py-3 rounded-xl">${escapeHtml(t('logout'))}</button>
      </div>
    </div>
  `);
}

export async function confirmLogoutNow() {
  closeModal();
  try {
    await sb.auth.signOut();
  } catch (e) {
    console.error('Sign out error:', e);
  }
  resetSessionState();
  showToast(t('logout_done'), 'info');
  appHooks.renderApp();
}

/*************************************************************************
 * 3. TRILINGUAL EYE-CATCHING HERO LANDING & CLEAN 404 PAGE
 *************************************************************************/
export function render404Page() {
  return `
    <div class="p-6 min-h-[75vh] flex flex-col items-center justify-center text-center animate-fade-up">
      <div class="w-20 h-20 rounded-3xl bg-amber-100 dark:bg-midnight-800 border border-amber-300 dark:border-gold-400/40 flex items-center justify-center text-4xl mb-4">
        🧭
      </div>
      <span class="text-xs font-extrabold tracking-widest text-amber-700 dark:text-gold-400 bg-amber-100 dark:bg-gold-400/15 px-3 py-1 rounded-full">ERROR 404</span>
      <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white mt-3">${escapeHtml(t('err_404_title'))}</h1>
      <p class="text-xs text-slate-500 dark:text-slate-400 mt-1.5">${escapeHtml(t('err_404_sub'))}</p>
      <button onclick="exit404ToHome()" class="mt-6 gold-gradient text-midnight-950 font-extrabold text-sm px-6 py-3 rounded-xl shadow-lg hover:brightness-105 active:scale-95 transition">
        ← ${escapeHtml(t('nav_home'))}
      </button>
    </div>
  `;
}

export function renderLandingLogin() {
  const isSignup = uiState.authMode === 'signup';
  const pendingRef = getPendingReferralCode();

  return `
    <div class="px-4 sm:px-6 py-5 space-y-5 animate-fade-up">
      ${pendingRef ? `
        <div class="bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-400 rounded-2xl px-4 py-3 text-xs font-bold text-emerald-900 dark:text-emerald-200 text-center shadow-sm">
          ${escapeHtml(t('ref_banner_landing', { code: pendingRef }))}
        </div>
      ` : ''}

      <!-- Eye-Catching Atmospheric Hero Banner -->
      <section class="hero-banner rounded-3xl p-5 sm:p-6 text-center text-white">
        <div class="relative z-10">
          <span class="inline-flex items-center gap-1.5 bg-gold-400/15 border border-gold-400/40 text-gold-300 text-[11px] font-bold px-3 py-1 rounded-full">
            <span>🇱🇰</span><span>${escapeHtml(t('hero_badge'))}</span>
          </span>

          <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mt-3">
            ${escapeHtml(t('hero_title_1'))} — <span class="text-gold-400">${escapeHtml(t('hero_title_2'))}</span>
          </h1>
          <p class="text-xs sm:text-sm text-slate-200/90 mt-2 max-w-md mx-auto leading-relaxed">
            ${escapeHtml(t('hero_sub'))}
          </p>

          <div class="grid grid-cols-3 gap-2 mt-4">
            <div class="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl py-2.5 px-2">
              <div class="text-lg">📚</div>
              <div class="text-[11px] font-bold text-gold-300 mt-0.5 truncate">${escapeHtml(t('feat_theory'))}</div>
            </div>
            <div class="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl py-2.5 px-2">
              <div class="text-lg">⏱️</div>
              <div class="text-[11px] font-bold text-emerald-300 mt-0.5 truncate">${escapeHtml(t('feat_paper'))}</div>
            </div>
            <div class="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl py-2.5 px-2">
              <div class="text-lg">🏆</div>
              <div class="text-[11px] font-bold text-sky-300 mt-0.5 truncate">${escapeHtml(t('feat_rank'))}</div>
            </div>
          </div>
        </div>
      </section>

      <!-- Clean Focused Auth Card -->
      <section class="surface-card rounded-3xl p-5 sm:p-6 max-w-md mx-auto">
        <h2 class="text-base font-extrabold text-slate-900 dark:text-white text-center mb-4">
          ${escapeHtml(isSignup ? t('signup_title') : t('login_title'))}
        </h2>

        <button onclick="handleGoogleLogin()"
          class="w-full bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 font-extrabold text-sm py-3 px-4 rounded-xl shadow-sm active:scale-[0.98] transition flex items-center justify-center gap-2.5">
          <svg class="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"/>
            <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"/>
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"/>
          </svg>
          <span>${escapeHtml(t('google_btn'))}</span>
        </button>

        <div class="flex items-center gap-2 my-4">
          <div class="h-px bg-slate-200 dark:bg-slate-700 flex-1"></div>
          <span class="text-[11px] text-slate-400">${escapeHtml(t('or_email'))}</span>
          <div class="h-px bg-slate-200 dark:bg-slate-700 flex-1"></div>
        </div>

        <div class="grid grid-cols-2 gap-1 bg-slate-100 dark:bg-midnight-950 p-1 rounded-xl mb-3.5">
          <button type="button" onclick="setAuthMode('signin')" class="py-1.5 rounded-lg text-xs font-extrabold transition ${!isSignup ? 'bg-white dark:bg-midnight-700 text-slate-900 dark:text-gold-400 shadow-sm' : 'text-slate-500 dark:text-slate-400'}">
            ${escapeHtml(t('signin_tab'))}
          </button>
          <button type="button" onclick="setAuthMode('signup')" class="py-1.5 rounded-lg text-xs font-extrabold transition ${isSignup ? 'bg-white dark:bg-midnight-700 text-slate-900 dark:text-gold-400 shadow-sm' : 'text-slate-500 dark:text-slate-400'}">
            ${escapeHtml(t('signup_tab'))}
          </button>
        </div>

        <form onsubmit="handleEmailAuth(event)" class="space-y-3">
          ${isSignup ? `
            <div>
              <label for="auth-nickname" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">${escapeHtml(t('nickname_label'))}</label>
              <input id="auth-nickname" type="text" required maxlength="32" placeholder="Kasun_MSO"
                class="w-full bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none" />
            </div>
            <div>
              <label for="auth-exam" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">${escapeHtml(t('exam_label'))}</label>
              <select id="auth-exam"
                class="w-full bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none">
                ${EXAM_OPTIONS.map(ex => `<option value="${escapeHtml(ex)}">${escapeHtml(getExamLabel(ex))}</option>`).join('')}
              </select>
            </div>
          ` : ''}

          <div>
            <label for="auth-email" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">${escapeHtml(t('email_label'))}</label>
            <input id="auth-email" type="email" required autocomplete="email" placeholder="you@gmail.com"
              class="w-full bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none" />
          </div>

          <div>
            <label for="auth-password" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">${escapeHtml(t('password_label'))}</label>
            <div class="relative">
              <input id="auth-password" type="${uiState.showPassword ? 'text' : 'password'}" required minlength="${isSignup ? 8 : 6}" autocomplete="${isSignup ? 'new-password' : 'current-password'}" placeholder="${isSignup ? '8+ chars' : '6+ chars'}"
                class="w-full bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 focus:border-amber-500 rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none" />
              <button type="button" onclick="togglePasswordVisibility()" aria-label="Toggle Password"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-white">
                <span id="pw-eye-icon">${uiState.showPassword ? '🙈' : '👁️'}</span>
              </button>
            </div>
          </div>

          <button id="auth-submit-btn" type="submit"
            class="cta-shimmer w-full gold-gradient text-midnight-950 font-extrabold text-sm py-3 rounded-xl shadow-md hover:brightness-105 active:scale-[0.98] transition">
            ${escapeHtml(isSignup ? t('signup_btn') : t('signin_btn'))}
          </button>
        </form>

        <p class="text-[10px] text-slate-500 dark:text-slate-400 text-center mt-3">
          ${escapeHtml(t('security_note'))}
        </p>
      </section>

      <!-- Separated Pricing & FAQ Trigger -->
      <div class="text-center">
        <button onclick="openFaqModal()"
          class="inline-flex items-center gap-2 surface-subtle hover:border-amber-400 dark:hover:border-gold-400/50 rounded-full px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 transition">
          <span>ℹ️</span>
          <span>${escapeHtml(t('view_details_faq'))}</span>
          <span class="text-amber-600 dark:text-gold-400">→</span>
        </button>
      </div>

      ${renderAppFooter()}
    </div>
  `;
}
