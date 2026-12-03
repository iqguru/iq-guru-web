/*************************************************************************
 * IQ Guru (IQ ගුරු) — Main Router, Header State & Modular Bootstrap
 * File: js/app.js
 *************************************************************************/

import {
  appState,
  uiState,
  registerAppHooks,
  initTheme,
  toggleTheme,
  captureUtmParams,
  fetchLiveLeaderboard,
  getLevelInfo,
  copyText,
  closeModal,
  initScrollAndModalListeners,
  renderSkeletonView
} from './state-utils.js';

import {
  initSupabaseAuth,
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
  renderTopicDetail,
  handlePracticeAnswer,
  promptProUpgrade
} from './dashboard-theory.js';

import {
  renderExamsList,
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
  fetchAdminPendingSlips,
  openAdminModal,
  adminHandleLiveSlip,
  downloadSampleCsv,
  handleLiveCsvUpload
} from './pro-admin.js';

/*************************************************************************
 * 1. HASH ROUTING & 404 HANDLING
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

function trigger404Demo() {
  uiState.is404Route = true;
  window.location.hash = '#/not-found-page';
  renderApp();
  window.scrollTo({ top: 0, behavior: 'smooth' });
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
 * 2. HEADER, NAVIGATION & CORE VIEW RENDERER
 *************************************************************************/
function updateHeaderUI() {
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

  if (dot) dot.classList.toggle('hidden', appState.adminSlips.length === 0);

  if (uiState.activeExam && !uiState.activeExam.submitted) {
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
    if (subBadge) subBadge.innerHTML = `<span>Level ${lvl.level} • ${lvl.title}${proTag}</span>`;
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
    if (subBadge) subBadge.innerHTML = `<span>● Live Platform</span>`;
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

function navigateTo(tab, withSkeleton = true) {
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => renderApp(), 140);
  } else {
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function renderApp() {
  updateHeaderUI();
  const main = document.getElementById('main-content');
  if (!main) return;

  if (uiState.is404Route) {
    main.innerHTML = render404Page();
    return;
  }

  if (appState.authLoading) {
    main.innerHTML = renderSkeletonView('IQ Guru සජීවී පද්ධතියට සම්බන්ධ වෙමින් පවතී...');
    return;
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
      main.innerHTML = renderExamsList();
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
 * 3. REGISTER HOOKS & EXPOSE HANDLERS FOR INLINE HTML EVENTS
 *************************************************************************/
registerAppHooks({
  renderApp,
  updateHeaderUI,
  navigateTo,
  syncAdminSlips: fetchAdminPendingSlips
});

Object.assign(window, {
  // Core Router & Global UI
  renderApp,
  navigateTo,
  handleBrandClick,
  trigger404Demo,
  exit404ToHome,
  toggleTheme,
  copyText,
  closeModal,

  // Auth
  handleGoogleLogin,
  handleEmailAuth,
  setAuthMode,
  togglePasswordVisibility,
  handleLogout,
  confirmLogoutNow,

  // Dashboard, Profile, Daily Challenge, Mistake Bank & Theory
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
  handlePracticeAnswer,
  promptProUpgrade,

  // Exam Room & Scoreboard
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
  openAdminModal,
  adminHandleLiveSlip,
  downloadSampleCsv,
  handleLiveCsvUpload
});

/*************************************************************************
 * 4. APPLICATION BOOTSTRAP
 *************************************************************************/
function bootstrapApp() {
  initTheme();
  captureUtmParams();
  checkHashRoute();
  initScrollAndModalListeners();

  // Close modal when clicking backdrop outside modal box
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