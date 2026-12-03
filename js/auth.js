/*************************************************************************
 * IQ Guru (IQ ගුරු) — Deadlock-Free Auth, Landing/Login & 404 View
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

import { EXAM_OPTIONS } from './data.js';

import {
  appState,
  uiState,
  appHooks,
  resetSessionState,
  getUtmData,
  fetchUserExamAttempts,
  fetchLiveLeaderboard,
  showToast,
  openModal,
  closeModal,
  renderFaqSection,
  renderAppFooter
} from './state-utils.js';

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
    scrubUrlParameters(['code', 'state'], true);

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
          scrubUrlParameters(['code', 'state'], true);
          // Defer DB queries outside the auth lock to prevent Supabase JS v2 deadlock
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

  try {
    // 1. Fetch user profile from public.profiles
    let { data: profile, error: profErr } = await sb
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();

    if (profErr) {
      console.error('Profile fetch error:', profErr);
      showToast(`Profile පූරණ දෝෂය: ${profErr.message}`, 'error', 4500);
    }

    // Fallback profile row creation if DB trigger did not populate yet
    if (!profile && !profErr) {
      const utm = getUtmData();
      const { data: inserted, error: upsertErr } = await sb
        .from('profiles')
        .upsert({
          id: uid,
          nickname: metaName.slice(0, 32),
          target_exam: session.user.user_metadata?.target_exam || 'MSO 2026',
          utm_source: utm.source,
          utm_campaign: utm.campaign
        }, { onConflict: 'id' })
        .select('*')
        .maybeSingle();

      if (upsertErr) {
        console.error('Profile fallback upsert error:', upsertErr);
        showToast(`ගිණුම Database හි සැකසීම අසාර්ථකයි: ${upsertErr.message}`, 'error', 4500);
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

    // 2. Check active PRO expiration & pending bank slips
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

    appState.user = {
      id: uid,
      email,
      phone: profile.phone || '',
      nickname: profile.nickname || metaName,
      targetExam: profile.target_exam || 'MSO 2026',
      xp: Number(profile.xp_points) || 0,
      streak: Number(profile.streak_days) || 1,
      plan: computedPlan,
      planLabel: profile.plan_label || (isActivePro ? 'PRO Active' : 'Free Account'),
      planExpiresAt: profile.plan_expires_at || null,
      role: profile.role || 'user',
      dailyChallengeDone: localStorage.getItem(`iq_daily_${uid}_${new Date().toDateString()}`) === '1'
    };

    appState.lastSyncedUid = uid;

    // 3. Load recent exam attempts, live leaderboard & admin pending dot in parallel
    const tasks = [
      fetchUserExamAttempts(uid),
      fetchLiveLeaderboard(uiState.rankFilter)
    ];
    if (appState.user.role === 'admin' && typeof appHooks.syncAdminSlips === 'function') {
      tasks.push(appHooks.syncAdminSlips(false));
    }
    await Promise.all(tasks);
  } catch (err) {
    console.error('Data sync error:', err);
    showToast('දත්ත පූරණයේ දෝෂයකි. කරුණාකර පිටුව Refresh කර නැවත උත්සාහ කරන්න.', 'error', 4500);
  } finally {
    appState.isSyncingProfile = false;
    appState.authLoading = false;
    appHooks.renderApp();
  }
}

/*************************************************************************
 * 2. AUTH ACTIONS (GOOGLE OAUTH, EMAIL SIGN IN/UP, LOGOUT)
 *************************************************************************/
export async function handleGoogleLogin() {
  try {
    const strictRedirectUri = getStrictRedirectUri();
    createOAuthCsrfIntent();
    showToast('ආරක්ෂිත Google PKCE පිවිසුම වෙත යොමු වෙමින් පවතී...', 'info', 2500);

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
    showToast('Google Login දෝෂය: ' + (err.message || 'නැවත උත්සාහ කරන්න'), 'error', 4000);
  }
}

export async function handleEmailAuth(e) {
  if (e) e.preventDefault();

  // Brute-force / Credential Stuffing Rate Limit Guard
  const rate = checkAuthRateLimit();
  if (!rate.allowed) {
    showToast(`🛡️ ආරක්ෂාව සඳහා තත්පර ${rate.waitSec}ක් රැඳී සිට නැවත උත්සාහ කරන්න.`, 'error', 4000);
    return;
  }

  const email = (document.getElementById('auth-email')?.value || '').trim();
  const password = (document.getElementById('auth-password')?.value || '').trim();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showToast('කරුණාකර නිවැරදි Email ලිපිනයක් ඇතුළත් කරන්න.', 'error');
    return;
  }
  if (uiState.authMode === 'signup' && password.length < 8) {
    showToast('නව ගිණුමක් සඳහා මුරපදය අවම වශයෙන් අක්ෂර 8ක් විය යුතුය.', 'error');
    return;
  }
  if (password.length < 6) {
    showToast('මුරපදය (Password) අවම වශයෙන් අක්ෂර 6ක් විය යුතුය.', 'error');
    return;
  }

  const btn = document.getElementById('auth-submit-btn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'රැඳී සිටින්න...';
  }

  try {
    if (uiState.authMode === 'signup') {
      const nickname = ((document.getElementById('auth-nickname')?.value || '').trim() || email.split('@')[0]).slice(0, 32);
      const examSelect = document.getElementById('auth-exam')?.value;
      const targetExam = EXAM_OPTIONS.includes(examSelect) ? examSelect : 'MSO 2026';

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
        showToast(`ආයුබෝවන් ${nickname}! ගිණුම සාර්ථකව සැකසුණා.`, 'success');
      } else {
        showToast('ගිණුම සෑදුණා! කරුණාකර ඔබගේ Email පරීක්ෂා කර Confirm කර Login වන්න.', 'gold', 6000);
        uiState.authMode = 'signin';
        appHooks.renderApp();
      }
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
      clearAuthFailures();
      showToast('සාර්ථකව පිවිසුණා! 🎉', 'success');
    }
  } catch (err) {
    console.error('Email auth error:', err);
    recordAuthFailure();
    showToast('පිවිසීම අසාර්ථකයි. Email සහ මුරපදය නැවත පරීක්ෂා කරන්න.', 'error', 4000);
    if (btn) {
      btn.disabled = false;
      btn.textContent = uiState.authMode === 'signup' ? 'නොමිලේ ගිණුම සාදන්න →' : 'පිවිසෙන්න (Sign In) →';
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
      <h3 class="text-base font-extrabold text-slate-900 dark:text-white">ගිණුමෙන් ඉවත් වන්නද?</h3>
      <p class="text-xs text-slate-600 dark:text-slate-300 mt-1.5">ඔබගේ XP ලකුණු සහ PRO තත්ත්වය Supabase Database හි ආරක්ෂිතව සුරැකී ඇත.</p>
      <div class="flex gap-2.5 mt-5">
        <button onclick="closeModal()" class="flex-1 surface-subtle text-slate-700 dark:text-slate-200 text-xs font-bold py-3 rounded-xl">නැහැ</button>
        <button onclick="confirmLogoutNow()" class="flex-1 bg-red-600 hover:bg-red-500 text-white text-xs font-extrabold py-3 rounded-xl">ඔව්, ඉවත් වන්න</button>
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
  showToast('ඔබ සාර්ථකව ඉවත් වුණා.', 'info');
  appHooks.renderApp();
}

/*************************************************************************
 * 3. LANDING / LOGIN VIEW & CLEAN 404 PAGE
 *************************************************************************/
export function render404Page() {
  return `
    <div class="p-6 min-h-[75vh] flex flex-col items-center justify-center text-center animate-fade-up">
      <div class="w-20 h-20 rounded-3xl bg-amber-100 dark:bg-midnight-800 border border-amber-300 dark:border-gold-400/40 flex items-center justify-center text-4xl mb-4">
        🧭
      </div>
      <span class="text-xs font-extrabold tracking-widest text-amber-700 dark:text-gold-400 bg-amber-100 dark:bg-gold-400/15 px-3 py-1 rounded-full">ERROR 404</span>
      <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white mt-3">ඔබ සෙවූ පිටුව හමු නොවීය</h1>
      <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-2 max-w-sm leading-relaxed">
        මෙම සබැඳිය (Link) වෙනස් වී හෝ වැරදියට සටහන් වී ඇත. කරුණාකර IQ Guru මුල් පිටුව වෙත ආපසු යන්න.
      </p>
      <button onclick="exit404ToHome()" class="mt-6 gold-gradient text-midnight-950 font-extrabold text-sm px-6 py-3 rounded-xl shadow-lg hover:brightness-105 active:scale-95 transition">
        ← මුල් පිටුවට ආපසු යන්න
      </button>
    </div>
  `;
}

export function renderLandingLogin() {
  const isSignup = uiState.authMode === 'signup';
  return `
    <div class="px-4 sm:px-6 py-6 space-y-6 animate-fade-up">
      <section class="text-center">
        <span class="inline-flex items-center gap-1.5 bg-amber-100 dark:bg-gold-400/15 border border-amber-300 dark:border-gold-400/35 text-amber-800 dark:text-gold-400 text-[11px] font-bold px-3 py-1 rounded-full mb-3">
          <span>🇱🇰</span><span>ශ්‍රී ලංකා රජයේ තරග විභාග වේදිකාව</span>
        </span>
        <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
          රජයේ තරග විභාග IQ ජයගන්න — <span class="text-amber-600 dark:text-gold-400">IQ Guru</span> සමඟ
        </h1>
        <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-2 max-w-lg mx-auto leading-relaxed">
          MSO, SLFS, පුස්තකාලයාධිපති සහ SLAS විභාග සඳහා සිංහල කෙටි ක්‍රම, කාලයට අනුව Timed Model Papers සහ Weekly Scoreboard එකම තැනකින්.
        </p>

        <div class="grid grid-cols-3 gap-2.5 mt-5">
          <div class="surface-card rounded-2xl p-3 text-center">
            <div class="text-xl">📚</div>
            <div class="text-xs font-extrabold text-amber-700 dark:text-gold-400 mt-1">නොමිලේ පාඩම්</div>
            <div class="text-[10px] text-slate-500 dark:text-slate-400">IQ Theory & කෙටි ක්‍රම</div>
          </div>
          <div class="surface-card rounded-2xl p-3 text-center">
            <div class="text-xl">⏱️</div>
            <div class="text-xs font-extrabold text-emerald-700 dark:text-emerald-400 mt-1">1 Free Paper</div>
            <div class="text-[10px] text-slate-500 dark:text-slate-400">Timed Diagnostic</div>
          </div>
          <div class="surface-card rounded-2xl p-3 text-center">
            <div class="text-xl">🏆</div>
            <div class="text-xs font-extrabold text-sky-700 dark:text-sky-400 mt-1">Scoreboard</div>
            <div class="text-[10px] text-slate-500 dark:text-slate-400">සතිපතා තරගය</div>
          </div>
        </div>
      </section>

      <section class="surface-card rounded-3xl p-5 sm:p-6 max-w-md mx-auto">
        <h2 class="text-base font-extrabold text-slate-900 dark:text-white text-center">
          ${isSignup ? 'නොමිලේ ගිණුමක් අරඹන්න' : 'ඔබගේ ගිණුමට පිවිසෙන්න'}
        </h2>
        <p class="text-xs text-slate-500 dark:text-slate-400 text-center mt-1 mb-4">
          තත්පර 5න් Google ගිණුමෙන් පිවිසෙන්න — කිසිදු ගෙවීමක් නොමැතිව අත්හදා බලන්න.
        </p>

        <button onclick="handleGoogleLogin()"
          class="w-full bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 font-extrabold text-sm py-3 px-4 rounded-xl shadow-sm active:scale-[0.98] transition flex items-center justify-center gap-2.5">
          <svg class="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"/>
            <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"/>
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"/>
          </svg>
          <span>Google ගිණුමෙන් පිවිසෙන්න</span>
        </button>

        <div class="flex items-center gap-2 my-4">
          <div class="h-px bg-slate-200 dark:bg-slate-700 flex-1"></div>
          <span class="text-[11px] text-slate-400">හෝ Email භාවිතයෙන්</span>
          <div class="h-px bg-slate-200 dark:bg-slate-700 flex-1"></div>
        </div>

        <div class="grid grid-cols-2 gap-1 bg-slate-100 dark:bg-midnight-950 p-1 rounded-xl mb-3.5">
          <button type="button" onclick="setAuthMode('signin')" class="py-1.5 rounded-lg text-xs font-extrabold transition ${!isSignup ? 'bg-white dark:bg-midnight-700 text-slate-900 dark:text-gold-400 shadow-sm' : 'text-slate-500 dark:text-slate-400'}">
            පිවිසෙන්න (Sign In)
          </button>
          <button type="button" onclick="setAuthMode('signup')" class="py-1.5 rounded-lg text-xs font-extrabold transition ${isSignup ? 'bg-white dark:bg-midnight-700 text-slate-900 dark:text-gold-400 shadow-sm' : 'text-slate-500 dark:text-slate-400'}">
            ලියාපදිංචිය (Sign Up)
          </button>
        </div>

        <form onsubmit="handleEmailAuth(event)" class="space-y-3">
          ${isSignup ? `
            <div>
              <label for="auth-nickname" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">ඔබගේ නම / Nickname</label>
              <input id="auth-nickname" type="text" required maxlength="32" placeholder="උදා: Kasun_MSO"
                class="w-full bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none" />
            </div>
            <div>
              <label for="auth-exam" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">ඉලක්කගත විභාගය</label>
              <select id="auth-exam" class="w-full bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none">
                ${EXAM_OPTIONS.map(ex => `<option value="${ex}">${ex}</option>`).join('')}
              </select>
            </div>
          ` : ''}

          <div>
            <label for="auth-email" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Email ලිපිනය</label>
            <input id="auth-email" type="email" required autocomplete="email" placeholder="you@gmail.com"
              class="w-full bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none" />
          </div>

          <div>
            <label for="auth-password" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">මුරපදය (Password)</label>
            <div class="relative">
              <input id="auth-password" type="${uiState.showPassword ? 'text' : 'password'}" required minlength="${isSignup ? 8 : 6}" autocomplete="${isSignup ? 'new-password' : 'current-password'}" placeholder="${isSignup ? 'අවම අක්ෂර 8ක්' : 'අවම අක්ෂර 6ක්'}"
                class="w-full bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 focus:border-amber-500 rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none" />
              <button type="button" onclick="togglePasswordVisibility()" aria-label="මුරපදය පෙන්වන්න"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-white">
                <span id="pw-eye-icon">${uiState.showPassword ? '🙈' : '👁️'}</span>
              </button>
            </div>
          </div>

          <button id="auth-submit-btn" type="submit"
            class="w-full gold-gradient text-midnight-950 font-extrabold text-sm py-3 rounded-xl shadow-md hover:brightness-105 active:scale-[0.98] transition">
            ${isSignup ? 'නොමිලේ ගිණුම සාදන්න →' : 'පිවිසෙන්න (Sign In) →'}
          </button>
        </form>

        <p class="text-[10px] text-slate-500 dark:text-slate-400 text-center mt-3.5">
          🛡️ PKCE OAuth + CSRF ආරක්ෂිත පිවිසුම — ඔබගේ දත්ත සම්පූර්ණයෙන්ම ආරක්ෂිතයි.
        </p>
      </section>

      <section class="surface-subtle rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div>
          <h2 class="text-xs font-extrabold text-slate-900 dark:text-white">සරල, අවංක Prepaid සැලසුම් (Auto-Charge නැත)</h2>
          <p class="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
            මාසිකව <strong>රු. 900/-</strong> හෝ 3-මාසිකව <strong>රු. 2,200/-</strong> (රු. 500/- ක ඉතිරියක්!).
          </p>
        </div>
        <span class="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/60 px-3 py-1 rounded-full shrink-0">
          Bank Slip / WhatsApp
        </span>
      </section>

      ${renderFaqSection()}
      ${renderAppFooter()}
    </div>
  `;
}