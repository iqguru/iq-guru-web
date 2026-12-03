/*************************************************************************
 * IQ Guru (IQ ගුරු) — Global State, Verified DB Sync, Expiry Reminder,
 *                     Custom Exam Selector & UI Utilities
 * File: js/state-utils.js
 *************************************************************************/

import { sb, escapeHtml, sanitizeUtmValue } from './security-supabase.js';
import { FAQ_ITEMS, FALLBACK_LEADERBOARD, getPaperById } from './data.js';
import { t } from './i18n.js';

const THEME_KEY = 'iq_guru_theme';
const UTM_KEY = 'iq_guru_utm_data';
const MISTAKES_KEY = 'iq_guru_local_mistakes_v1';

// Callback hooks registered by js/app.js to avoid circular imports
export const appHooks = {
  renderApp: () => {},
  updateHeaderUI: () => {},
  navigateTo: () => {}
};

export function registerAppHooks(hooks) {
  Object.assign(appHooks, hooks);
}

/*************************************************************************
 * 1. GLOBAL APPLICATION & UI RUNTIME STATE
 *************************************************************************/
export const appState = {
  session: null,
  authLoading: true,
  isSyncingProfile: false,
  lastSyncedUid: null,
  user: {
    id: null,
    email: '',
    phone: '',
    nickname: 'Student_SL',
    targetExam: 'MSO 2026',
    xp: 0,
    streak: 1,
    plan: 'free', // 'free' | 'pending' | 'pro'
    planLabel: 'Free Account',
    planExpiresAt: null,
    role: 'user',
    dailyChallengeDone: false
  },
  completedPapers: [],
  mistakeBank: loadLocalMistakes(),
  liveLeaderboard: [],
  adminSlips: [],
  adminStats: { totalUsers: 0, activePro: 0 }
};

export const uiState = {
  currentTab: 'dashboard',
  is404Route: false,
  authMode: 'signin', // 'signin' | 'signup'
  showPassword: false,

  activeTopicId: null,
  activeTopicSubTab: 'theory',
  topicSearchQuery: '',
  practiceAnswers: {},

  rankFilter: 'සියලුම',
  rankPage: 1,
  RANKS_PER_PAGE: 5,

  mistakePage: 1,
  MISTAKES_PER_PAGE: 3,

  selectedPlanType: '3month', // 'monthly' | '3month'
  selectedPayMethod: 'bank', // 'bank' | 'payhere'
  selectedSlipFile: null,
  uploadedSlipPreviewUrl: null,
  isSubmittingSlip: false,

  activeExam: null,
  examTimerInterval: null
};

export function resetSessionState() {
  if (uiState.examTimerInterval) {
    clearInterval(uiState.examTimerInterval);
    uiState.examTimerInterval = null;
  }
  uiState.activeExam = null;
  uiState.activeTopicId = null;

  appState.session = null;
  appState.authLoading = false;
  appState.isSyncingProfile = false;
  appState.lastSyncedUid = null;
  appState.user = {
    id: null,
    email: '',
    phone: '',
    nickname: 'Student_SL',
    targetExam: 'MSO 2026',
    xp: 0,
    streak: 1,
    plan: 'free',
    planLabel: 'Free Account',
    planExpiresAt: null,
    role: 'user',
    dailyChallengeDone: false
  };
  appState.completedPapers = [];
  appState.adminSlips = [];
}

/*************************************************************************
 * 2. LOCAL PERSISTENCE (MISTAKES, UTM, THEME)
 *************************************************************************/
export function loadLocalMistakes() {
  try {
    const raw = localStorage.getItem(MISTAKES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

export function saveLocalMistakes() {
  try {
    localStorage.setItem(MISTAKES_KEY, JSON.stringify(appState.mistakeBank));
  } catch (e) {
    console.error('Mistake save error:', e);
  }
}

export function addMistake(qObj) {
  if (!qObj || !qObj.id) return;
  if (!appState.mistakeBank.some(m => m.id === qObj.id)) {
    appState.mistakeBank.push(qObj);
    saveLocalMistakes();
  }
}

export function captureUtmParams() {
  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source');
    const utmMedium = params.get('utm_medium');
    const utmCampaign = params.get('utm_campaign');

    if (utmSource || utmCampaign || utmMedium) {
      localStorage.setItem(UTM_KEY, JSON.stringify({
        source: sanitizeUtmValue(utmSource, 'Direct'),
        medium: sanitizeUtmValue(utmMedium, 'none'),
        campaign: sanitizeUtmValue(utmCampaign, 'organic'),
        capturedAt: new Date().toLocaleString('si-LK')
      }));
    } else if (!localStorage.getItem(UTM_KEY)) {
      localStorage.setItem(UTM_KEY, JSON.stringify({
        source: 'fb_organic / Direct',
        medium: 'social',
        campaign: 'iq_guru_2026_launch',
        capturedAt: new Date().toLocaleString('si-LK')
      }));
    }
  } catch (e) {
    console.error('UTM capture skipped:', e);
  }
}

export function getUtmData() {
  try {
    return JSON.parse(localStorage.getItem(UTM_KEY)) || { source: 'Direct', campaign: 'organic' };
  } catch (e) {
    return { source: 'Direct', campaign: 'organic' };
  }
}

export function initTheme() {
  const saved = localStorage.getItem(THEME_KEY) || 'dark';
  applyTheme(saved);
}

export function applyTheme(mode) {
  const root = document.documentElement;
  const icon = document.getElementById('theme-icon');
  const metaTheme = document.querySelector('meta[name="theme-color"]');

  if (mode === 'light') {
    root.classList.remove('dark');
    if (icon) icon.textContent = '🌙';
    if (metaTheme) metaTheme.setAttribute('content', '#F8FAFC');
  } else {
    root.classList.add('dark');
    if (icon) icon.textContent = '☀️';
    if (metaTheme) metaTheme.setAttribute('content', '#0B132B');
  }
  try { localStorage.setItem(THEME_KEY, mode); } catch (e) {}
}

export function toggleTheme() {
  const isDark = document.documentElement.classList.contains('dark');
  applyTheme(isDark ? 'light' : 'dark');
  showToast(isDark ? 'Light Mode ☀️' : 'Dark Mode 🌙', 'info', 1800);
}

/*************************************************************************
 * 3. VERIFIED SUPABASE DATABASE SYNC (NO SILENT FAILURES)
 *************************************************************************/
export async function syncProfileSafeUpdate(fields, { showErrorToast = true } = {}) {
  if (!appState.user.id) {
    return { ok: false, error: new Error('User not signed in') };
  }

  const safePayload = { updated_at: new Date().toISOString() };
  const allowedKeys = ['nickname', 'phone', 'target_exam', 'xp_points', 'streak_days', 'utm_source', 'utm_campaign'];
  allowedKeys.forEach(k => {
    if (fields[k] !== undefined) safePayload[k] = fields[k];
  });

  try {
    const { data, error } = await sb
      .from('profiles')
      .update(safePayload)
      .eq('id', appState.user.id)
      .select('id, nickname, phone, target_exam, xp_points, role, plan_status')
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      const { data: created, error: upsertErr } = await sb
        .from('profiles')
        .upsert({
          id: appState.user.id,
          nickname: appState.user.nickname,
          target_exam: appState.user.targetExam,
          xp_points: appState.user.xp,
          ...safePayload
        }, { onConflict: 'id' })
        .select('id, nickname, phone, target_exam, xp_points, role, plan_status')
        .maybeSingle();

      if (upsertErr) throw upsertErr;
      if (!created) throw new Error('Profile row could not be saved.');
      return { ok: true, data: created };
    }

    return { ok: true, data };
  } catch (err) {
    console.error('Verified profile sync failed:', err);
    if (showErrorToast) {
      showToast(`දත්ත සුරැකීම අසාර්ථකයි: ${err.message || 'Database දෝෂයකි'}`, 'error', 4500);
    }
    return { ok: false, error: err };
  }
}

export async function saveExamAttemptToDb(attempt) {
  if (!appState.user.id) return { ok: false, error: new Error('No user session') };

  try {
    const { data, error } = await sb
      .from('exam_attempts')
      .insert({
        user_id: appState.user.id,
        paper_id: attempt.dbPaperId || attempt.paperId,
        score: attempt.score,
        total_questions: attempt.total,
        accuracy_pct: attempt.pct,
        avg_speed_sec: attempt.avgSpeed,
        xp_earned: attempt.xpEarned
      })
      .select('id')
      .maybeSingle();

    if (error) throw error;
    return { ok: true, data };
  } catch (err) {
    console.error('Exam attempt DB save failed:', err);
    showToast(`විභාග ප්‍රතිඵල Database හි සුරැකීම අසාර්ථකයි: ${err.message || 'Schema/RLS පරීක්ෂා කරන්න'}`, 'error', 5000);
    return { ok: false, error: err };
  }
}

export async function fetchUserExamAttempts(uid) {
  if (!uid) return;
  try {
    const { data, error } = await sb
      .from('exam_attempts')
      .select('*')
      .eq('user_id', uid)
      .order('completed_at', { ascending: false })
      .limit(30);

    if (error) {
      console.error('Exam attempts fetch error:', error);
      return;
    }

    appState.completedPapers = (data || []).map(row => {
      const p = getPaperById(row.paper_id, appState.user.targetExam);
      return {
        paperId: row.paper_id,
        dbPaperId: row.paper_id,
        title: p ? p.title : row.paper_id,
        score: row.score,
        total: row.total_questions,
        pct: row.accuracy_pct,
        avgSpeed: row.avg_speed_sec,
        date: new Date(row.completed_at).toLocaleDateString('si-LK')
      };
    });
  } catch (e) {
    console.error('Exam attempts load skipped:', e);
  }
}

export async function fetchLiveLeaderboard(filter = 'සියලුම') {
  try {
    const { data, error } = await sb.rpc('get_weekly_leaderboard', { p_exam_filter: filter });
    if (error) {
      console.error('Leaderboard RPC error:', error);
      return;
    }
    if (Array.isArray(data)) {
      appState.liveLeaderboard = data.map(row => ({
        id: row.user_id,
        nickname: row.nickname || 'Student_SL',
        exam: row.target_exam || 'General IQ',
        xp: Number(row.xp_points) || 0,
        accuracy: Number(row.avg_accuracy) || 0,
        avgSpeed: Number(row.avg_speed) || 55,
        isMe: row.user_id === appState.user.id
      }));
    }
  } catch (e) {
    console.error('Leaderboard load skipped:', e);
  }
}

/*************************************************************************
 * 4. UNIVERSAL EXAM SELECTOR & PRO EXPIRY REMINDER
 *************************************************************************/
export async function updateUserTargetExam(rawExamName) {
  const cleanExam = String(rawExamName || '').trim().slice(0, 48);
  if (!cleanExam) return;

  if (cleanExam === '__CUSTOM__') {
    openCustomExamModal();
    return;
  }

  const res = await syncProfileSafeUpdate({ target_exam: cleanExam });
  if (res.ok) {
    appState.user.targetExam = cleanExam;
    showToast(`🎯 ඉලක්කගත විභාගය: ${cleanExam}`, 'success', 2400);
    appHooks.renderApp();
  }
}

export function openCustomExamModal() {
  openModal(`
    <div class="p-5 space-y-3.5">
      <div class="flex items-center justify-between">
        <h3 class="text-base font-extrabold text-slate-900 dark:text-white">🎯 වෙනත් තරග විභාගයක් එක් කරන්න</h3>
        <button onclick="closeModal()" aria-label="${escapeHtml(t('close'))}" class="text-slate-400 hover:text-slate-900 dark:hover:text-white text-xl">✕</button>
      </div>
      <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
        ඔබ සූදානම් වන ඕනෑම රජයේ හෝ ආයතනික තරග විභාගයක නම සඳහන් කරන්න (උදා: ග්‍රාම නිලධාරී, රේගු, තැපැල්, ගුරු විභාග).
      </p>
      <div>
        <label for="custom-exam-input" class="sr-only">Exam Name</label>
        <input id="custom-exam-input" type="text" maxlength="48" placeholder="උදා: ග්‍රාම නිලධාරී 2026 / Customs"
          class="w-full bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none" />
      </div>
      <div class="flex gap-2">
        <button onclick="closeModal()" class="flex-1 surface-subtle text-xs font-bold py-2.5 rounded-xl text-slate-700 dark:text-slate-200">${escapeHtml(t('cancel'))}</button>
        <button onclick="saveCustomExamFromModal()" class="flex-1 gold-gradient text-midnight-950 text-xs font-extrabold py-2.5 rounded-xl shadow">${escapeHtml(t('save'))}</button>
      </div>
    </div>
  `);
}

export async function saveCustomExamFromModal() {
  const val = (document.getElementById('custom-exam-input')?.value || '').trim().slice(0, 48);
  if (!val) {
    showToast('කරුණාකර විභාගයේ නම ඇතුළත් කරන්න.', 'error');
    return;
  }
  closeModal();
  await updateUserTargetExam(val);
}

export function getProExpiryInfo() {
  if (appState.user.plan !== 'pro' || !appState.user.planExpiresAt) {
    return { expiringSoon: false, daysLeft: null, dateLabel: '' };
  }
  const exp = new Date(appState.user.planExpiresAt);
  if (isNaN(exp.getTime())) {
    return { expiringSoon: false, daysLeft: null, dateLabel: '' };
  }
  const diffMs = exp.getTime() - Date.now();
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  return {
    expiringSoon: daysLeft >= 0 && daysLeft <= 7,
    daysLeft,
    dateLabel: exp.toLocaleDateString('si-LK')
  };
}

export function renderProExpiryBanner() {
  const info = getProExpiryInfo();
  if (!info.expiringSoon) return '';

  const msg = info.daysLeft <= 0
    ? t('expiry_warn_today')
    : t('expiry_warn_days', { days: info.daysLeft });

  return `
    <div class="expiry-banner rounded-2xl p-3.5 flex items-center justify-between gap-3 animate-fade-up">
      <div class="flex items-start gap-2.5 min-w-0">
        <span class="text-xl shrink-0">⏰</span>
        <div class="min-w-0">
          <div class="text-xs font-extrabold text-amber-900 dark:text-amber-300">${escapeHtml(t('expiry_warn_title'))}</div>
          <p class="text-[11px] text-amber-800 dark:text-amber-100 mt-0.5 leading-snug">
            ${escapeHtml(msg)} <span class="opacity-80">(${escapeHtml(info.dateLabel)})</span>
          </p>
        </div>
      </div>
      <button onclick="navigateTo('pro')" class="shrink-0 bg-amber-500 hover:bg-amber-400 text-midnight-950 text-[11px] font-extrabold px-3 py-1.5 rounded-xl shadow-sm transition">
        ${escapeHtml(t('renew_now'))}
      </button>
    </div>
  `;
}

/*************************************************************************
 * 5. STATS, LEVELS & UI HELPER UTILITIES
 *************************************************************************/
export function getLevelInfo(xp) {
  if (xp >= 600) return { level: 4, title: 'Exam Ready', nextXp: 1000, pct: 100, color: 'text-amber-600 dark:text-gold-400' };
  if (xp >= 350) return { level: 3, title: 'Speed Master', nextXp: 600, pct: Math.min(100, Math.round(((xp - 350) / 250) * 100)), color: 'text-emerald-600 dark:text-emerald-400' };
  if (xp >= 150) return { level: 2, title: 'Challenger', nextXp: 350, pct: Math.min(100, Math.round(((xp - 150) / 200) * 100)), color: 'text-sky-600 dark:text-sky-400' };
  return { level: 1, title: 'Beginner', nextXp: 150, pct: Math.min(100, Math.round((xp / 150) * 100)), color: 'text-slate-600 dark:text-slate-300' };
}

export function getAggregatedStats() {
  const papers = appState.completedPapers;
  if (papers.length === 0) return { count: 0, accuracy: 0, avgSpeed: 0 };
  const totalQ = papers.reduce((a, p) => a + p.total, 0);
  const totalScore = papers.reduce((a, p) => a + p.score, 0);
  const avgSpeed = Math.round(papers.reduce((a, p) => a + p.avgSpeed, 0) / papers.length);
  return { count: papers.length, accuracy: Math.round((totalScore / totalQ) * 100), avgSpeed };
}

export function getCombinedLeaderboard() {
  const real = appState.liveLeaderboard || [];
  if (real.length >= 3) {
    return real
      .map(r => (r.isMe ? { ...r, nickname: `${r.nickname} (ඔබ)` } : r))
      .sort((a, b) => b.xp - a.xp);
  }
  const stats = getAggregatedStats();
  const meEntry = {
    id: appState.user.id || 'me',
    nickname: `${appState.user.nickname} (ඔබ)`,
    exam: appState.user.targetExam,
    accuracy: stats.accuracy || 0,
    avgSpeed: stats.avgSpeed || 55,
    xp: appState.user.xp,
    isMe: true
  };
  const merged = [
    ...real.map(r => (r.isMe ? { ...r, nickname: `${r.nickname} (ඔබ)` } : r)),
    ...(real.some(r => r.isMe) ? [] : [meEntry]),
    ...FALLBACK_LEADERBOARD
  ];
  return merged.sort((a, b) => b.xp - a.xp);
}

export function getUserRank() {
  const combined = getCombinedLeaderboard();
  const idx = combined.findIndex(u => u.isMe);
  return idx >= 0 ? idx + 1 : combined.length + 1;
}

export function showToast(message, type = 'success', duration = 3200) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const styles = {
    success: 'bg-emerald-900 border-emerald-500 text-emerald-50',
    error: 'bg-red-900 border-red-500 text-red-50',
    gold: 'bg-midnight-900 border-gold-400 text-gold-300 gold-glow',
    info: 'bg-slate-900 border-sky-400 text-sky-50'
  };
  const icons = { success: '✅', error: '⚠️', gold: '🏆', info: '💬' };

  const el = document.createElement('div');
  el.className = `toast-anim pointer-events-auto border rounded-2xl px-4 py-3 text-xs sm:text-sm font-medium shadow-xl flex items-center gap-2.5 ${styles[type] || styles.info}`;
  el.innerHTML = `<span class="text-base shrink-0">${icons[type] || 'ℹ️'}</span><span class="leading-snug">${escapeHtml(message)}</span>`;
  container.appendChild(el);

  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, duration);
}

export async function copyText(text, label) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      showToast(`${label} පිටපත් විය! ✓ (${text})`, 'success', 2400);
      return;
    }
  } catch (e) {}

  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showToast(`${label} පිටපත් විය! ✓ (${text})`, 'success', 2400);
  } catch (e) {
    showToast('පිටපත් කිරීමට නොහැකි විය.', 'error');
  }
  document.body.removeChild(ta);
}

export function openModal(htmlContent) {
  const overlay = document.getElementById('modal-overlay');
  const box = document.getElementById('modal-box');
  if (!overlay || !box) return;
  box.innerHTML = htmlContent;
  overlay.classList.remove('hidden');
}

export function closeModal() {
  const overlay = document.getElementById('modal-overlay');
  if (overlay) overlay.classList.add('hidden');
}

export function initScrollAndModalListeners() {
  window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;

    const bar = document.getElementById('scroll-progress-bar');
    if (bar) bar.style.width = pct + '%';

    const topBtn = document.getElementById('scroll-top-btn');
    if (topBtn) {
      if (scrollTop > 220) topBtn.classList.remove('hidden');
      else topBtn.classList.add('hidden');
    }
  }, { passive: true });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
}

/*************************************************************************
 * 6. SHARED REUSABLE UI FRAGMENTS (CLEAN FOOTER & SEPARATED FAQ MODAL)
 *************************************************************************/
export function renderSkeletonView(label = 'Loading...') {
  return `
    <div class="p-4 space-y-4">
      <div class="text-xs font-semibold text-slate-500 dark:text-slate-400 text-center pt-2">${escapeHtml(label)}</div>
      <div class="skeleton h-28 rounded-3xl w-full"></div>
      <div class="grid grid-cols-2 gap-3">
        <div class="skeleton h-20 rounded-2xl"></div>
        <div class="skeleton h-20 rounded-2xl"></div>
      </div>
      <div class="skeleton h-24 rounded-2xl w-full"></div>
    </div>
  `;
}

export function renderFaqSection() {
  return `
    <div class="space-y-2">
      ${FAQ_ITEMS.map(item => `
        <details class="surface-subtle rounded-2xl p-3.5 group">
          <summary class="cursor-pointer list-none flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
            <span>${item.q}</span>
            <span class="text-amber-600 dark:text-gold-400 text-base shrink-0 group-open:rotate-45 transition-transform">+</span>
          </summary>
          <p class="text-xs text-slate-600 dark:text-slate-300 mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-700/70 leading-relaxed">
            ${item.a}
          </p>
        </details>
      `).join('')}
    </div>
  `;
}

export function openFaqModal() {
  openModal(`
    <div class="p-5 flex flex-col max-h-[86vh]">
      <div class="flex items-center justify-between mb-3 shrink-0">
        <h3 class="text-base font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('faq_modal_btn'))}</h3>
        <button onclick="closeModal()" aria-label="${escapeHtml(t('close'))}" class="text-slate-400 hover:text-slate-900 dark:hover:text-white text-xl">✕</button>
      </div>

      <div class="overflow-y-auto space-y-3 pr-1">
        <div class="bg-amber-50 dark:bg-midnight-800 border border-amber-300 dark:border-gold-400/35 rounded-2xl p-3.5 text-xs space-y-1">
          <div class="font-extrabold text-amber-800 dark:text-gold-400">👑 සරල Prepaid සැලසුම් (Auto-Charge නැත)</div>
          <p class="text-slate-700 dark:text-slate-200 leading-relaxed">
            මාසිකව <strong>රු. 900/-</strong> (දින 30) හෝ 3-මාසිකව <strong>රු. 2,200/-</strong> (දින 90 — රු. 500/- ක ඉතිරියක්). Bank Slip හෝ WhatsApp හරහා ක්ෂණිකව සක්‍රිය කළ හැක.
          </p>
        </div>
        ${renderFaqSection()}
      </div>

      <button onclick="closeModal()" class="mt-4 w-full surface-subtle text-slate-800 dark:text-white text-xs font-extrabold py-2.5 rounded-xl shrink-0">
        ${escapeHtml(t('close'))}
      </button>
    </div>
  `);
}

export function renderAppFooter() {
  return `
    <footer class="mt-8 pt-4 pb-2 border-t border-slate-200 dark:border-slate-800/80 text-center space-y-1.5 no-print">
      <p class="text-[11px] text-slate-500 dark:text-slate-400">
        ${escapeHtml(t('footer_copy'))}
      </p>
      <div class="flex items-center justify-center text-[11px]">
        <button onclick="copyText('0702529347', 'WhatsApp')" class="text-emerald-700 dark:text-emerald-400 hover:underline font-semibold">
          WhatsApp: 070 252 9347
        </button>
      </div>
    </footer>
  `;
}