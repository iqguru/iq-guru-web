/*************************************************************************
 * IQ Guru (IQ ගුරු) — Global State, Verified DB Sync & UI Utilities
 * File: js/state-utils.js
 *************************************************************************/

import { sb, escapeHtml, sanitizeUtmValue } from './security-supabase.js';
import { MODEL_PAPERS, FAQ_ITEMS, FALLBACK_LEADERBOARD } from './data.js';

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

// Shared mutable UI state across all page modules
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
  showToast(isDark ? 'දිවා කියවීමේ Light Mode සක්‍රියයි ☀️' : 'රාත්‍රී Midnight Blue Dark Mode සක්‍රියයි 🌙', 'info', 2000);
}

/*************************************************************************
 * 3. VERIFIED SUPABASE DATABASE SYNC (NO SILENT FAILURES)
 *************************************************************************/
export async function syncProfileSafeUpdate(fields, { showErrorToast = true } = {}) {
  if (!appState.user.id) {
    return { ok: false, error: new Error('User not signed in') };
  }

  // Whitelist only user-editable columns (never role/plan_status)
  const safePayload = { updated_at: new Date().toISOString() };
  const allowedKeys = ['nickname', 'phone', 'target_exam', 'xp_points', 'streak_days', 'utm_source', 'utm_campaign'];
  allowedKeys.forEach(k => {
    if (fields[k] !== undefined) safePayload[k] = fields[k];
  });

  try {
    // Attempt update and explicitly verify a row was returned
    const { data, error } = await sb
      .from('profiles')
      .update(safePayload)
      .eq('id', appState.user.id)
      .select('id, nickname, phone, target_exam, xp_points, role, plan_status')
      .maybeSingle();

    if (error) throw error;

    // If profile row was missing in DB, create it via upsert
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
      if (!created) throw new Error('Profile row could not be saved (RLS/DB check failed).');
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
        paper_id: attempt.paperId,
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
      const p = MODEL_PAPERS.find(m => m.id === row.paper_id);
      return {
        paperId: row.paper_id,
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
 * 4. STATS, LEVELS & UI HELPER UTILITIES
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

export function showToast(message, type = 'success', duration = 3400) {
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

  // Close modal on Escape key
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
}

/*************************************************************************
 * 5. SHARED REUSABLE UI FRAGMENTS
 *************************************************************************/
export function renderSkeletonView(label = 'Supabase වෙතින් දත්ත පූරණය වෙමින් පවතී...') {
  return `
    <div class="p-4 space-y-4">
      <div class="text-xs font-semibold text-slate-500 dark:text-slate-400 text-center pt-2">${escapeHtml(label)}</div>
      <div class="skeleton h-28 rounded-3xl w-full"></div>
      <div class="grid grid-cols-2 gap-3">
        <div class="skeleton h-20 rounded-2xl"></div>
        <div class="skeleton h-20 rounded-2xl"></div>
      </div>
      <div class="skeleton h-24 rounded-2xl w-full"></div>
      <div class="skeleton h-24 rounded-2xl w-full"></div>
    </div>
  `;
}

export function renderFaqSection() {
  return `
    <section aria-label="නිතර අසන ප්‍රශ්න" class="pt-2 space-y-2.5">
      <h2 class="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
        <span>❓</span><span>නිතර අසන ප්‍රශ්න (FAQ)</span>
      </h2>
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
    </section>
  `;
}

export function renderAppFooter() {
  return `
    <footer class="mt-8 pt-4 pb-2 border-t border-slate-200 dark:border-slate-800/80 text-center space-y-1.5 no-print">
      <p class="text-[11px] text-slate-500 dark:text-slate-400">
        © 2026 IQ Guru (IQ ගුරු) • ශ්‍රී ලංකා රජයේ තරග විභාග පුහුණු වේදිකාව
      </p>
      <div class="flex items-center justify-center gap-3 text-[11px]">
        <button onclick="copyText('0702529347', 'WhatsApp අංකය')" class="text-emerald-700 dark:text-emerald-400 hover:underline font-semibold">
          WhatsApp: 070 252 9347
        </button>
        <span class="text-slate-400">•</span>
        <button onclick="trigger404Demo()" class="text-slate-500 dark:text-slate-400 hover:text-amber-600 dark:hover:text-gold-400 underline">
          404 පිටුව
        </button>
      </div>
    </footer>
  `;
}