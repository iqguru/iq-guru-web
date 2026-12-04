/*************************************************************************
 * IQ Guru (IQ ගුරු) — Global State, Live DB IQ Topics, Paid-Only Referrals,
 *                     Feedback / Bug Reports & Trilingual UI Utilities
 * File: js/state-utils.js
 *************************************************************************/

import { sb, SECURITY_CONFIG, escapeHtml, sanitizeUtmValue } from './security-supabase.js';
import { EXAM_OPTIONS, FAQ_ITEMS, FALLBACK_LEADERBOARD, IQ_TOPICS, getPaperById, getQuestionById } from './data.js';
import { t, pick } from './i18n.js';

const THEME_KEY = 'iq_guru_theme';
const UTM_KEY = 'iq_guru_utm_data';
const MISTAKES_KEY = 'iq_guru_local_mistakes_v1';
const PENDING_REF_KEY = 'iq_guru_pending_ref_v1';

const LOADING_TIPS = [
  '💡 ඉඟිය: අවම වශයෙන් 1ක් (At least 1) ගැටලුවලදී 1 − P(නැත) සූත්‍රය යොදන්න.',
  '💡 ඉඟිය: km/h → m/s කිරීමට 5/18 න් ගුණ කරන්න.',
  '💡 ඉඟිය: ඔරලෝසු කෝණය = |30H − 5.5M|.',
  '💡 ඉඟිය: Exam Mode තුළ එක් ප්‍රශ්නයකට තත්පර 50ට අඩු වේගයක් ඉලක්ක කරන්න.'
];

// Callback hooks registered by js/app.js to avoid circular imports
export const appHooks = {
  renderApp: () => {},
  updateHeaderUI: () => {},
  navigateTo: () => {},
  refreshSession: null,
  syncAdminData: null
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
    targetExam: 'General IQ',
    xp: 0,
    streak: 1,
    plan: 'free', // 'free' | 'pending' | 'pro'
    planLabel: 'Free Account',
    planExpiresAt: null,
    role: 'user',
    referralCode: '',
    referredBy: null,
    referralCount: 0,
    hasPaidPro: false,
    referralRewarded: false,
    lastDailyDate: null,
    dailyChallengeDone: false
  },
  pastPapersCatalog: [],
  pastPapersCatalogAttempted: false,
  pastPaperDetailsCache: {},
  topicsCatalog: [],
  topicDetailsCache: {},
  topicsLoadedFromDb: false,
  topicsCatalogAttempted: false,
  completedPapers: [],
  mistakeBank: loadLocalMistakes(),
  liveLeaderboard: [],
  adminSlips: [],
  adminFeedbacks: [],
  adminStats: { totalUsers: 0, activePro: 0 }
};

export const uiState = {
  currentTab: 'dashboard',
  is404Route: false,
  authMode: 'signin', // 'signin' | 'signup'
  showPassword: false,

  activeTopicId: null,
  activeTopicSubTab: 'theory',
  topicDetailLoading: false,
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

  feedbackRating: 5,
  feedbackContext: '',
  adminActiveTab: 'slips', // 'slips' | 'feedbacks' | 'csv'

  activeExam: null,
  examTimerInterval: null,
  dailyTimerInterval: null
};

export function resetSessionState() {
  if (uiState.examTimerInterval) {
    clearInterval(uiState.examTimerInterval);
    uiState.examTimerInterval = null;
  }
  if (uiState.dailyTimerInterval) {
    clearInterval(uiState.dailyTimerInterval);
    uiState.dailyTimerInterval = null;
  }
  uiState.activeExam = null;
  uiState.activeTopicId = null;
  uiState.topicDetailLoading = false;

  appState.session = null;
  appState.authLoading = false;
  appState.isSyncingProfile = false;
  appState.lastSyncedUid = null;
  appState.user = {
    id: null,
    email: '',
    phone: '',
    nickname: 'Student_SL',
    targetExam: 'General IQ',
    xp: 0,
    streak: 1,
    plan: 'free',
    planLabel: 'Free Account',
    planExpiresAt: null,
    role: 'user',
    referralCode: '',
    referredBy: null,
    referralCount: 0,
    hasPaidPro: false,
    referralRewarded: false,
    lastDailyDate: null,
    dailyChallengeDone: false
  };
  appState.pastPapersCatalog = [];
  appState.pastPapersCatalogAttempted = false;
  appState.pastPaperDetailsCache = {};
  appState.topicsCatalog = [];
  appState.topicDetailsCache = {};
  appState.topicsLoadedFromDb = false;
  appState.topicsCatalogAttempted = false;
  appState.completedPapers = [];
  appState.adminSlips = [];
  appState.adminFeedbacks = [];
}

/*************************************************************************
 * 2. LIVE DATABASE IQ TOPICS & PAST/MODEL PAPERS LOADERS
 *************************************************************************/
export async function fetchTopicsCatalog(force = false) {
  if (!appState.session) return appState.topicsCatalog;
  if (appState.topicsCatalogAttempted && !force && appState.topicsLoadedFromDb) {
    return appState.topicsCatalog;
  }
  appState.topicsCatalogAttempted = true;
  try {
    const { data, error } = await sb.rpc('get_topics_catalog_v2');
    if (error) throw error;
    if (Array.isArray(data) && data.length > 0) {
      appState.topicsCatalog = data.map(row => ({
        id: row.id,
        sortOrder: Number(row.sort_order) || 0,
        subject: row.subject || 'iq',
        icon: row.icon || '📘',
        isPro: Boolean(row.is_pro),
        title: row.title_json || {},
        subtitle: row.subtitle_json || {},
        keywords: row.keywords || '',
        updated: row.updated_json || {},
        practiceCount: Number(row.practice_count) || 0
      }));
      appState.topicsLoadedFromDb = true;
    }
  } catch (err) {
    console.error('fetchTopicsCatalog error:', err);
  }
  return appState.topicsCatalog;
}

export async function fetchPastPapersCatalog(force = false) {
  if (!appState.session) return [];
  if (appState.pastPapersCatalogAttempted && !force && appState.pastPapersCatalog.length > 0) {
    return appState.pastPapersCatalog;
  }
  appState.pastPapersCatalogAttempted = true;
  try {
    const { data, error } = await sb.rpc('get_past_papers_catalog');
    if (error) throw error;
    appState.pastPapersCatalog = (data || []).map(row => ({
      id: row.id,
      examCategory: row.exam_category,
      examYear: row.exam_year,
      paperType: row.paper_type,
      subject: row.subject || 'iq',
      sortOrder: row.sort_order,
      isPro: Boolean(row.is_pro),
      durationMin: Number(row.duration_min) || 30,
      title: row.title_json || {},
      subtitle: row.subtitle_json || {},
      questionCount: Number(row.question_count) || 0,
      bestPct: Number(row.best_pct ?? -1),
      attemptsCount: Number(row.attempts_count) || 0
    }));
  } catch (err) {
    console.error('fetchPastPapersCatalog error:', err);
  }
  return appState.pastPapersCatalog;
}

export async function fetchPastPaperDetail(paperId) {
  if (!appState.session) return { ok: false, reason: 'unauthorized' };
  if (appState.pastPaperDetailsCache[paperId]) {
    return { ok: true, paper: appState.pastPaperDetailsCache[paperId] };
  }
  try {
    const { data, error } = await sb.rpc('get_past_paper_detail', { p_paper_id: paperId });
    if (error) throw error;
    if (!data?.ok) return { ok: false, reason: data?.reason || 'error' };
    appState.pastPaperDetailsCache[paperId] = data.paper;
    return { ok: true, paper: data.paper };
  } catch (err) {
    console.error('fetchPastPaperDetail error:', err);
    return { ok: false, reason: 'error' };
  }
}

export function getDailyGoalStats() {
  const todayKey = `iqguru_daily_q_${new Date().toISOString().slice(0, 10)}`;
  const done = Number(localStorage.getItem(todayKey) || 0);
  const target = 20;
  return { done, target, pct: Math.min(100, Math.round((done / target) * 100)) };
}

export function incrementDailyGoal(count = 1) {
  const todayKey = `iqguru_daily_q_${new Date().toISOString().slice(0, 10)}`;
  const next = Number(localStorage.getItem(todayKey) || 0) + count;
  localStorage.setItem(todayKey, String(next));
}

export async function fetchTopicDetail(topicId) {
  if (!topicId) return { ok: false, reason: 'invalid' };

  if (appState.topicDetailsCache[topicId]) {
    return { ok: true, topic: appState.topicDetailsCache[topicId] };
  }

  if (appState.topicsLoadedFromDb) {
    try {
      const { data, error } = await sb.rpc('get_iq_topic_detail', { p_topic_id: topicId });
      if (error) throw error;
      if (data?.ok && data?.topic) {
        appState.topicDetailsCache[topicId] = data.topic;
        return { ok: true, topic: data.topic };
      }
      return { ok: false, reason: data?.reason || 'not_found' };
    } catch (err) {
      console.error('Topic detail RPC error:', err);
      return { ok: false, reason: 'network_error' };
    }
  }

  const local = IQ_TOPICS.find(item => item.id === topicId);
  if (local) {
    appState.topicDetailsCache[topicId] = local;
    return { ok: true, topic: local };
  }
  return { ok: false, reason: 'not_found' };
}

/*************************************************************************
 * 3. LOCAL PERSISTENCE (TRILINGUAL MISTAKES, UTM, REFERRAL, THEME)
 *************************************************************************/
export function loadLocalMistakes() {
  try {
    const raw = localStorage.getItem(MISTAKES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.map(item => (item?.id ? (getQuestionById(item.id) || item) : item));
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
    const canonical = getQuestionById(qObj.id) || qObj;
    appState.mistakeBank.push(canonical);
    saveLocalMistakes();
  }
}

export function captureReferralParam() {
  try {
    const params = new URLSearchParams(window.location.search);
    const refRaw = params.get('ref') || params.get('invite');
    if (refRaw) {
      const cleaned = refRaw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 16);
      if (cleaned.length >= 4) {
        localStorage.setItem(PENDING_REF_KEY, cleaned);
      }
    }
  } catch (e) {}
}

export function getPendingReferralCode() {
  try {
    return localStorage.getItem(PENDING_REF_KEY) || '';
  } catch (e) {
    return '';
  }
}

export function clearPendingReferralCode() {
  try {
    localStorage.removeItem(PENDING_REF_KEY);
  } catch (e) {}
}

export function canInviteFriends() {
  return Boolean(appState.user.hasPaidPro || appState.user.role === 'admin');
}

export function hasReferralDiscount() {
  return Boolean(appState.user.referredBy && !appState.user.hasPaidPro && !appState.user.referralRewarded);
}

export function getMyReferralLink() {
  const base = SECURITY_CONFIG.CANONICAL_APP_URL;
  if (!canInviteFriends()) return base;
  const code = appState.user.referralCode || '';
  return code ? `${base}?ref=${encodeURIComponent(code)}` : base;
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
        capturedAt: new Date().toLocaleString('en-LK')
      }));
    } else if (!localStorage.getItem(UTM_KEY)) {
      localStorage.setItem(UTM_KEY, JSON.stringify({
        source: 'fb_organic / Direct',
        medium: 'social',
        campaign: 'iq_guru_launch',
        capturedAt: new Date().toLocaleString('en-LK')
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
    if (metaTheme) metaTheme.setAttribute('content', '#091124');
  }
  try { localStorage.setItem(THEME_KEY, mode); } catch (e) {}
}

export function toggleTheme() {
  const isDark = document.documentElement.classList.contains('dark');
  applyTheme(isDark ? 'light' : 'dark');
  showToast(isDark ? 'Light Mode ☀️' : 'Dark Mode 🌙', 'info', 1800);
}

/*************************************************************************
 * 4. VERIFIED SUPABASE DATABASE SYNC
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
      const isDup = err?.code === '23505' || String(err?.message || '').toLowerCase().includes('nickname');
      showToast(
        isDup
          ? 'මෙම Nickname එක දැනටමත් වෙනත් අයෙකු භාවිතා කරයි. වෙනත් නමක් තෝරන්න.'
          : `Save failed: ${err.message || 'Database error'}`,
        'error',
        4500
      );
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
    showToast(`${t('db_save_warn')} (${err.message || 'DB'})`, 'error', 5000);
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
        date: new Date(row.completed_at).toLocaleDateString('en-LK')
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
 * 5. PAID-ONLY REFERRAL SYSTEM (RS. 150 DISCOUNT + +5 PRO DAYS FOR INVITER)
 *************************************************************************/
export async function claimReferralCode(rawCode, { silent = false } = {}) {
  if (!appState.user.id) return { ok: false };
  const clean = String(rawCode || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 16);
  if (clean.length < 4) {
    if (!silent) showToast(t('ref_err_invalid'), 'error');
    return { ok: false };
  }

  try {
    const { data, error } = await sb.rpc('claim_referral', { p_code: clean });
    if (error) throw error;

    if (data?.ok) {
      clearPendingReferralCode();
      showToast(t('ref_claimed_ok', { name: data.referrer_name || 'Friend' }), 'gold', 5500);
      if (typeof appHooks.refreshSession === 'function' && appState.session) {
        await appHooks.refreshSession(appState.session, { force: true });
      }
      return { ok: true, data };
    }

    const reason = data?.reason || 'invalid_code';
    if (reason === 'already_claimed' || reason === 'self_referral' || reason === 'already_paid') {
      clearPendingReferralCode();
    }

    if (!silent) {
      const msgMap = {
        self_referral: t('ref_err_self'),
        already_claimed: t('ref_err_already'),
        already_paid: t('ref_err_already_paid'),
        referrer_not_pro: t('ref_err_not_pro'),
        invalid_code: t('ref_err_invalid')
      };
      showToast(msgMap[reason] || `Referral Error: ${reason}`, 'error', 5000);
    }
    return { ok: false, reason };
  } catch (err) {
    console.error('Claim referral error:', err);
    if (!silent) showToast(err.message || t('ref_err_invalid'), 'error');
    return { ok: false };
  }
}

export function openReferralModal() {
  if (!canInviteFriends()) {
    showToast(t('ref_err_not_pro'), 'info', 3500);
    appHooks.navigateTo('pro');
    return;
  }

  const code = appState.user.referralCode || '...';
  const link = getMyReferralLink();
  const count = appState.user.referralCount || 0;
  const waShareUrl = `https://wa.me/?text=${encodeURIComponent(t('ref_wa_text', { link }))}`;

  openModal(`
    <div class="p-5 space-y-4">
      <div class="flex items-center justify-between">
        <h3 class="text-base font-extrabold text-amber-700 dark:text-gold-400">${escapeHtml(t('ref_modal_title'))}</h3>
        <button onclick="closeModal()" aria-label="${escapeHtml(t('close'))}" class="text-slate-400 hover:text-slate-900 dark:hover:text-white text-xl">✕</button>
      </div>

      <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
        ${escapeHtml(t('ref_modal_sub'))}
      </p>

      <div class="surface-subtle rounded-2xl p-4 text-center space-y-2 border-amber-400/40">
        <div class="text-[11px] font-bold text-slate-500 dark:text-slate-400">${escapeHtml(t('ref_your_code'))}</div>
        <div class="text-2xl font-extrabold font-mono tracking-widest text-amber-700 dark:text-gold-400">${escapeHtml(code)}</div>
        <div class="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
          ${escapeHtml(t('ref_invited_count', { count, days: count * 5 }))}
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button onclick="copyReferralLink()" class="surface-card hover:border-amber-400 text-slate-900 dark:text-white text-xs font-extrabold py-3 px-3 rounded-xl transition">
          ${escapeHtml(t('ref_copy_link'))}
        </button>
        <a href="${waShareUrl}" target="_blank" rel="noopener noreferrer"
          class="bg-emerald-600 hover:bg-emerald-500 text-white text-center text-xs font-extrabold py-3 px-3 rounded-xl shadow transition">
          ${escapeHtml(t('ref_share_wa'))}
        </a>
      </div>
    </div>
  `);
}

export async function submitManualReferralCode(inputId = 'pro-ref-code') {
  const input = document.getElementById(inputId);
  const btn = document.getElementById('claim-ref-btn');
  const val = (input?.value || '').trim();
  if (!val) return;

  if (btn) btn.disabled = true;
  const res = await claimReferralCode(val, { silent: false });
  if (res.ok) {
    closeModal();
  } else if (btn) {
    btn.disabled = false;
  }
}

export function copyReferralLink() {
  copyText(getMyReferralLink(), 'Invite Link');
}

/*************************************************************************
 * 6. FEEDBACK & QUESTION BUG REPORT SYSTEM (LIVE SUPABASE)
 *************************************************************************/
export function openFeedbackModal(presetCategory = 'suggestion', contextRef = '') {
  if (!appState.session) {
    showToast(t('login_title'), 'info');
    return;
  }

  uiState.feedbackRating = 5;
  uiState.feedbackContext = contextRef || '';

  openModal(`
    <div class="p-5 space-y-3.5">
      <div class="flex items-center justify-between">
        <h3 class="text-base font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('fb_modal_title'))}</h3>
        <button onclick="closeModal()" aria-label="${escapeHtml(t('close'))}" class="text-slate-400 hover:text-slate-900 dark:hover:text-white text-xl">✕</button>
      </div>

      <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">${escapeHtml(t('fb_modal_sub'))}</p>

      ${contextRef ? `
        <div class="bg-amber-50 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-400/40 rounded-xl px-3 py-2 text-[11px] font-bold text-amber-800 dark:text-amber-300">
          🚩 ${escapeHtml(contextRef)}
        </div>
      ` : ''}

      <form onsubmit="submitFeedback(event)" class="space-y-3">
        <div>
          <span class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">${escapeHtml(t('fb_rating_label'))}</span>
          <div id="fb-stars-row" class="flex items-center gap-1.5">
            ${[1, 2, 3, 4, 5].map(n => `
              <button type="button" onclick="setFeedbackRating(${n})" data-star="${n}"
                class="fb-star-btn w-9 h-9 rounded-xl border text-lg transition flex items-center justify-center ${n <= 5 ? 'bg-amber-100 dark:bg-gold-400/20 border-amber-400 text-amber-500' : 'surface-subtle text-slate-400'}">
                ★
              </button>
            `).join('')}
          </div>
        </div>

        <div>
          <label for="fb-category" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">${escapeHtml(t('fb_cat_label'))}</label>
          <select id="fb-category" class="w-full bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none">
            <option value="suggestion" ${presetCategory === 'suggestion' ? 'selected' : ''}>${escapeHtml(t('fb_cat_suggestion'))}</option>
            <option value="bug" ${presetCategory === 'bug' ? 'selected' : ''}>${escapeHtml(t('fb_cat_bug'))}</option>
            <option value="translation" ${presetCategory === 'translation' ? 'selected' : ''}>${escapeHtml(t('fb_cat_translation'))}</option>
            <option value="praise" ${presetCategory === 'praise' ? 'selected' : ''}>${escapeHtml(t('fb_cat_praise'))}</option>
          </select>
        </div>

        <div>
          <label for="fb-message" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">${escapeHtml(t('fb_msg_label'))}</label>
          <textarea id="fb-message" rows="3" required maxlength="1000" placeholder="${escapeHtml(t('fb_msg_placeholder'))}"
            class="w-full bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 focus:border-amber-500 rounded-xl px-3 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none resize-none"></textarea>
        </div>

        <button id="fb-submit-btn" type="submit" class="w-full gold-gradient text-midnight-950 font-extrabold text-sm py-3 rounded-xl shadow disabled:opacity-50">
          ${escapeHtml(t('fb_submit_btn'))}
        </button>
      </form>
    </div>
  `);
}

export function setFeedbackRating(stars) {
  uiState.feedbackRating = Math.min(5, Math.max(1, Number(stars) || 5));
  document.querySelectorAll('.fb-star-btn').forEach(btn => {
    const val = Number(btn.getAttribute('data-star'));
    if (val <= uiState.feedbackRating) {
      btn.className = 'fb-star-btn w-9 h-9 rounded-xl border text-lg transition flex items-center justify-center bg-amber-100 dark:bg-gold-400/20 border-amber-400 text-amber-500';
    } else {
      btn.className = 'fb-star-btn w-9 h-9 rounded-xl border text-lg transition flex items-center justify-center surface-subtle text-slate-400';
    }
  });
}

export function reportQuestionIssue(questionId) {
  openFeedbackModal('bug', t('report_q_context', { id: questionId }));
}

export async function submitFeedback(e) {
  if (e) e.preventDefault();
  if (!appState.user.id) return;

  const msg = (document.getElementById('fb-message')?.value || '').trim();
  const category = document.getElementById('fb-category')?.value || 'suggestion';
  const btn = document.getElementById('fb-submit-btn');

  if (msg.length < 3) {
    showToast(t('fb_err_short'), 'error');
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.textContent = t('submitting');
  }

  try {
    const { error } = await sb.from('feedbacks').insert({
      user_id: appState.user.id,
      nickname: appState.user.nickname || 'Student',
      rating: uiState.feedbackRating || 5,
      category,
      message: msg.slice(0, 1000),
      context_ref: uiState.feedbackContext || null
    });
    if (error) throw error;

    closeModal();
    showToast(t('fb_success'), 'success', 3800);
  } catch (err) {
    console.error('Feedback submit error:', err);
    showToast(`Error: ${err.message || 'Try again'}`, 'error', 4000);
    if (btn) {
      btn.disabled = false;
      btn.textContent = t('fb_submit_btn');
    }
  }
}

/*************************************************************************
 * 7. FIXED EXAM SELECTOR & PRO EXPIRY REMINDER
 *************************************************************************/
export async function updateUserTargetExam(rawExamName) {
  const cleanExam = EXAM_OPTIONS.includes(rawExamName) ? rawExamName : 'General IQ';
  const res = await syncProfileSafeUpdate({ target_exam: cleanExam });
  if (res.ok) {
    appState.user.targetExam = cleanExam;
    showToast(t('exam_switched_toast', { exam: cleanExam }), 'success', 2400);
    appHooks.renderApp();
  }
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
    dateLabel: exp.toLocaleDateString('en-LK')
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
 * 8. STATS, LEVELS, TOASTS, MODALS & SHARED FRAGMENTS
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
  const youTag = t('you_tag');
  const real = appState.liveLeaderboard || [];
  if (real.length >= 3) {
    return real
      .map(r => (r.isMe ? { ...r, nickname: `${r.nickname} (${youTag})` } : r))
      .sort((a, b) => b.xp - a.xp);
  }
  const stats = getAggregatedStats();
  const meEntry = {
    id: appState.user.id || 'me',
    nickname: `${appState.user.nickname} (${youTag})`,
    exam: appState.user.targetExam,
    accuracy: stats.accuracy || 0,
    avgSpeed: stats.avgSpeed || 55,
    xp: appState.user.xp,
    isMe: true
  };
  const merged = [
    ...real.map(r => (r.isMe ? { ...r, nickname: `${r.nickname} (${youTag})` } : r)),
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
      showToast(t('copied_toast', { label }), 'success', 2400);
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
    showToast(t('copied_toast', { label }), 'success', 2400);
  } catch (e) {
    showToast('Copy failed', 'error');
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
  if (uiState.dailyTimerInterval) {
    clearInterval(uiState.dailyTimerInterval);
    uiState.dailyTimerInterval = null;
  }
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

export function renderSkeletonView(message = '') {
  const label = message || 'සූදානම් වෙමින් පවතී...';
  const tip = LOADING_TIPS[Math.floor(Date.now() / 4000) % LOADING_TIPS.length];
  return `
    <div class="min-h-[62vh] flex flex-col items-center justify-center p-6 text-center space-y-4 animate-fade-up">
      <div class="relative flex items-center justify-center">
        <div class="absolute w-28 h-28 rounded-full bg-amber-400/15 blur-xl animate-pulse"></div>
        <div class="w-24 h-24 rounded-full border-2 border-dashed border-amber-400/60 iq-spin-slow"></div>
        <img src="assets/logo.png" alt="IQ Guru"
          class="absolute w-16 h-16 rounded-full object-cover ring-2 ring-amber-300/80 shadow-lg" />
      </div>

      <div class="space-y-1.5">
        <p class="text-sm font-extrabold text-slate-800 dark:text-amber-300">${escapeHtml(label)}</p>
        <div class="w-44 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden mx-auto">
          <div class="h-full w-1/2 bg-gradient-to-r from-amber-400 via-yellow-200 to-sky-400 rounded-full iq-loading-bar"></div>
        </div>
      </div>

      <p class="max-w-xs text-[11px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 rounded-xl px-3.5 py-2 leading-relaxed">
        ${escapeHtml(tip)}
      </p>
    </div>
  `;
}

export function renderFaqSection() {
  return `
    <div class="space-y-2">
      ${FAQ_ITEMS.map(item => `
        <details class="surface-subtle rounded-2xl p-3.5 group">
          <summary class="cursor-pointer list-none flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
            <span>${escapeHtml(pick(item.q))}</span>
            <span class="text-amber-600 dark:text-gold-400 text-base shrink-0 group-open:rotate-45 transition-transform">+</span>
          </summary>
          <p class="text-xs text-slate-600 dark:text-slate-300 mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-700/70 leading-relaxed">
            ${escapeHtml(pick(item.a))}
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
          <div class="font-extrabold text-amber-800 dark:text-gold-400">${escapeHtml(t('prepaid_summary_title'))}</div>
          <p class="text-slate-700 dark:text-slate-200 leading-relaxed">${escapeHtml(t('prepaid_summary_desc'))}</p>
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
      <div class="flex items-center justify-center gap-3 text-[11px]">
        <button onclick="copyText('0702529347', 'WhatsApp')" class="text-emerald-700 dark:text-emerald-400 hover:underline font-semibold">
          WhatsApp: 070 252 9347
        </button>
        ${appState.session ? `
          <span class="text-slate-400">•</span>
          <button onclick="openFeedbackModal('suggestion', '')" class="text-amber-700 dark:text-gold-400 hover:underline font-semibold">
            ${escapeHtml(t('feedback_btn'))}
          </button>
        ` : ''}
      </div>
    </footer>
  `;
}
