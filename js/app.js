/*************************************************************************
 * IQ Guru (IQ ගුරු) — Main Router, Trilingual Sync, Referral Capture & Boot
 * File: js/app.js
 *************************************************************************/

import { getLang, setLang, t } from './i18n.js';

import {
  renderExamHallPage,
  openExamHall,
  openPastPapersHub,
  openModelPapersHub
} from './past-papers.js';

import {
  appState,
  uiState,
  registerAppHooks,
  initTheme,
  toggleTheme,
  captureUtmParams,
  captureReferralParam,
  fetchLiveLeaderboard,
  updateUserTargetExam,
  openReferralModal,
  submitManualReferralCode,
  copyReferralLink,
  openFeedbackModal,
  setFeedbackRating,
  reportQuestionIssue,
  submitFeedback,
  openFaqModal,
  getLevelInfo,
  showToast,
  copyText,
  closeModal,
  initScrollAndModalListeners,
  renderSkeletonView
} from './state-utils.js';

import {
  initSupabaseAuth,
  handleSignedInSession,
  handleGoogleLogin,
  handleEmailAuth,
  setAuthMode,
  togglePasswordVisibility,
  handleLogout,
  confirmLogoutNow,
  render404Page,
  renderLandingLogin
} from './auth.js';

import {
  renderDashboard,
  openProgressModal,
  openEditProfileModal,
  saveProfileEdits,
  openDailyChallengeModal,
  answerDaily,
  openMistakeBankModal,
  retryMistake,
  renderTheoryArena,
  handleTopicSearchInput,
  openTopic,
  closeTopicDetail,
  setTopicSubTab,
  resetTopicPractice,
  renderTopicDetail,
  handlePracticeAnswer,
  promptProUpgrade
} from './dashboard-theory.js';

import {
  startExam,
  setExamQuestionIndex,
  prevExamQuestion,
  nextExamQuestion,
  selectExamOption,
  toggleMarkReview,
  confirmExitExam,
  exitExamConfirmed,
  confirmSubmitExam,
  finalizeExamWithSkeleton,
  exitExamResultTo,
  renderExamRoom,
  setRankFilter,
  changeRankPage,
  refreshLeaderboard,
  renderScoreboard
} from './exam-ranks.js';

import {
  setSelectedPlanType,
  setSelectedPayMethod,
  renderProUpgrade,
  handleSlipFileChange,
  submitLiveBankSlip,
  fetchAdminData,
  setAdminTab,
  openAdminModal,
  adminHandleLiveSlip,
  adminUpdateFeedbackStatus,
  downloadSampleCsv,
  handleLiveCsvUpload
} from './pro-admin.js';

/*************************************************************************
 * 1. TRILINGUAL SWITCHER & STATIC SHELL TRANSLATION
 *************************************************************************/
function applyStaticTranslations() {
  const lang = getLang();
  document.documentElement.lang = lang;

  const switcher = document.getElementById('lang-switcher');
  if (switcher && switcher.value !== lang) {
    switcher.value = lang;
  }

  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });
}

function changeLanguage(lang) {
  if (!setLang(lang)) return;
  applyStaticTranslations();
  renderApp();
  showToast(t('lang_switched'), 'info', 2000);
}

/*************************************************************************
 * 2. HASH ROUTING & 404 HANDLING
 *************************************************************************/
const VALID_HASH_ROUTES = ['', '#dashboard', '#theory', '#exams', '#ranks', '#pro', '#login'];

function checkHashRoute() {
  const h = window.location.hash;
  if (h && (h.includes('access_token=') || h.includes('refresh_token=') || h.includes('type=recovery'))) {
    uiState.is404Route = false;
    return;
  }
  uiState.is404Route = Boolean(h && !VALID_HASH_ROUTES.includes(h));
}

function resetInvalidHash() {
  const targetHash = appState.session ? '#dashboard' : '#login';
  try {
    if (window.location.protocol !== 'blob:') {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    } else {
      window.location.hash = targetHash;
    }
  } catch (e) {
    window.location.hash = targetHash;
  }
}

function exit404ToHome() {
  uiState.is404Route = false;
  uiState.currentTab = 'dashboard';
  resetInvalidHash();
  renderApp();
}

function handleBrandClick() {
  if (uiState.activeExam && !uiState.activeExam.submitted) {
    confirmExitExam();
    return;
  }
  if (uiState.is404Route) {
    uiState.is404Route = false;
    resetInvalidHash();
  }
  uiState.activeExam = null;
  if (appState.session) navigateTo('dashboard', false);
  else renderApp();
}

/*************************************************************************
 * 3. HEADER, NAVIGATION, EXAM FULL-FIT & CORE VIEW RENDERER
 *************************************************************************/
function updateHeaderUI() {
  const main = document.getElementById('main-content');
  const nav = document.getElementById('bottom-nav');
  const xpPill = document.getElementById('header-xp-pill');
  const xpVal = document.getElementById('header-xp');
  const adminBtn = document.getElementById('header-admin-btn');
  const logoutBtn = document.getElementById('header-logout-btn');
  const subBadge = document.getElementById('header-sub-badge');
  const floating = document.getElementById('floating-controls');
  const dot = document.getElementById('admin-pending-dot');

  const isLoggedIn = Boolean(appState.session);
  const isAdmin = isLoggedIn && appState.user.role === 'admin';
  const isLiveExam = Boolean(uiState.activeExam && !uiState.activeExam.submitted);
  const hasAdminAlerts = appState.adminSlips.length > 0
    || appState.adminFeedbacks.some(f => f.status === 'new');

  if (dot) dot.classList.toggle('hidden', !hasAdminAlerts);

  // Remove extra bottom scroll padding during active exams
  if (main) {
    main.classList.toggle('exam-active-main', isLiveExam);
  }

  if (isLiveExam) {
    if (nav) nav.classList.add('hidden');
    if (floating) floating.classList.add('hidden');
  } else {
    if (floating) floating.classList.remove('hidden');
    if (nav) {
      if (isLoggedIn && !uiState.is404Route) nav.classList.remove('hidden');
      else nav.classList.add('hidden');
    }
  }

  if (isLoggedIn) {
    const lvl = getLevelInfo(appState.user.xp);
    const proTag = appState.user.plan === 'pro' ? ' • PRO' : '';
    if (subBadge) subBadge.textContent = `Level ${lvl.level} • ${lvl.title}${proTag}`;
    if (xpPill) {
      xpPill.classList.remove('hidden');
      xpPill.classList.add('flex');
    }
    if (xpVal) xpVal.textContent = `${appState.user.xp} XP`;
    if (logoutBtn) logoutBtn.classList.remove('hidden');

    if (adminBtn) {
      if (isAdmin) {
        adminBtn.classList.remove('hidden');
        adminBtn.classList.add('flex');
      } else {
        adminBtn.classList.add('hidden');
        adminBtn.classList.remove('flex');
      }
    }
  } else {
    if (subBadge) subBadge.textContent = t('live_platform');
    if (xpPill) {
      xpPill.classList.add('hidden');
      xpPill.classList.remove('flex');
    }
    if (adminBtn) {
      adminBtn.classList.add('hidden');
      adminBtn.classList.remove('flex');
    }
    if (logoutBtn) logoutBtn.classList.add('hidden');
  }

  document.querySelectorAll('.nav-btn').forEach(btn => {
    if (btn.dataset.tab === uiState.currentTab) {
      btn.classList.remove('text-slate-500', 'dark:text-slate-400');
      btn.classList.add('text-amber-700', 'dark:text-gold-400', 'bg-amber-50', 'dark:bg-midnight-800');
    } else {
      btn.classList.add('text-slate-500', 'dark:text-slate-400');
      btn.classList.remove('text-amber-700', 'dark:text-gold-400', 'bg-amber-50', 'dark:bg-midnight-800');
    }
  });
}

function navigateTo(tab, withSkeleton = false) {
  if (uiState.activeExam && !uiState.activeExam.submitted) {
    confirmExitExam();
    return;
  }

  uiState.is404Route = false;
  uiState.activeExam = null;
  uiState.currentTab = tab;
  uiState.activeTopicId = null;

  if (tab === 'ranks' && appState.session) {
    fetchLiveLeaderboard(uiState.rankFilter).then(() => renderApp());
  }

  if (withSkeleton) {
    const main = document.getElementById('main-content');
    if (main) main.innerHTML = renderSkeletonView();
    updateHeaderUI();
    window.scrollTo({ top: 0, behavior: 'instant' });
    setTimeout(() => renderApp(), 120);
  } else {
    renderApp();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

function renderApp() {
  applyStaticTranslations();
  updateHeaderUI();
  const main = document.getElementById('main-content');
  if (!main) return;

  if (uiState.is404Route) {
    main.innerHTML = render404Page();
    return;
  }

  if (appState.authLoading) {
    main.innerHTML = renderSkeletonView(t('loading_app'));
    return;
  }

  const splash = document.getElementById('iqguru-splash');
  if (splash && !splash.dataset.hiding) {
    splash.dataset.hiding = '1';
    splash.classList.add('opacity-0', 'pointer-events-none');
    setTimeout(() => splash.remove(), 500);
  }
  
  if (!appState.session) {
    main.innerHTML = renderLandingLogin();
    return;
  }

  if (uiState.activeExam) {
    main.innerHTML = renderExamRoom();
    return;
  }

  switch (uiState.currentTab) {
    case 'dashboard':
      main.innerHTML = renderDashboard();
      break;
    case 'theory':
      main.innerHTML = uiState.activeTopicId ? renderTopicDetail() : renderTheoryArena();
      break;
    case 'exams':
      main.innerHTML = renderExamHallPage();
      break;
    case 'ranks':
      main.innerHTML = renderScoreboard();
      break;
    case 'pro':
      main.innerHTML = renderProUpgrade();
      break;
    default:
      main.innerHTML = renderDashboard();
  }
}

/*************************************************************************
 * 4. REGISTER HOOKS & EXPOSE HANDLERS FOR INLINE HTML EVENTS
 *************************************************************************/
registerAppHooks({
  renderApp,
  updateHeaderUI,
  navigateTo,
  refreshSession: handleSignedInSession,
  syncAdminData: fetchAdminData
});

Object.assign(window, {
  // Core Router, Language, Referrals & Feedbacks
  renderApp,
  navigateTo,
  handleBrandClick,
  exit404ToHome,
  changeLanguage,
  toggleTheme,
  copyText,
  closeModal,
  openFaqModal,
  updateUserTargetExam,
  openReferralModal,
  submitManualReferralCode,
  copyReferralLink,
  openFeedbackModal,
  setFeedbackRating,
  reportQuestionIssue,
  submitFeedback,

  // Auth
  handleGoogleLogin,
  handleEmailAuth,
  setAuthMode,
  togglePasswordVisibility,
  handleLogout,
  confirmLogoutNow,

  // Dashboard, Progress, Profile, Daily 5-Min Challenge, Mistake Bank & Theory
  openProgressModal,
  openEditProfileModal,
  saveProfileEdits,
  openDailyChallengeModal,
  answerDaily,
  openMistakeBankModal,
  retryMistake,
  handleTopicSearchInput,
  openTopic,
  closeTopicDetail,
  setTopicSubTab,
  resetTopicPractice,
  handlePracticeAnswer,
  promptProUpgrade,

  // Unified Exam Hall (Model Papers & Past Papers) + Legacy Diagnostic Exam Room & Scoreboard
  openExamHall,
  openPastPapersHub,
  openModelPapersHub,
  startExam,
  setExamQuestionIndex,
  prevExamQuestion,
  nextExamQuestion,
  selectExamOption,
  toggleMarkReview,
  confirmExitExam,
  exitExamConfirmed,
  confirmSubmitExam,
  finalizeExamWithSkeleton,
  exitExamResultTo,
  setRankFilter,
  changeRankPage,
  refreshLeaderboard,

  // PRO Plans, Bank Slip & Admin Panel
  setSelectedPlanType,
  setSelectedPayMethod,
  handleSlipFileChange,
  submitLiveBankSlip,
  setAdminTab,
  openAdminModal,
  adminHandleLiveSlip,
  adminUpdateFeedbackStatus,
  downloadSampleCsv,
  handleLiveCsvUpload
});

/*************************************************************************
 * 5. APPLICATION BOOTSTRAP
 *************************************************************************/
function bootstrapApp() {
  initTheme();
  applyStaticTranslations();
  captureUtmParams();
  captureReferralParam();
  checkHashRoute();
  initScrollAndModalListeners();

  const overlay = document.getElementById('modal-overlay');
  if (overlay) {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });
  }

  window.addEventListener('hashchange', () => {
    checkHashRoute();
    renderApp();
  });

  initSupabaseAuth();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapApp);
} else {
  bootstrapApp();
}
