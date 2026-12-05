/*************************************************************************
 * IQ Guru (IQ ගුරු) — Trilingual Eye-Comfort Dashboard, Daily 5-Min Challenge,
 *                     Paid-Only Referral Card, Unique Nickname Profile,
 *                     Mistake Bank & High-Advance 3-Stage Study Arena
 *                     (Smart Visual Notes + Searchable Tables + 3D Flashcards + MCQs)
 * File: js/dashboard-theory.js
 *************************************************************************/

import { sb, escapeHtml } from './security-supabase.js';
import {
  EXAM_OPTIONS,
  IQ_TOPICS,
  getExamLabel,
  getPapersForExam,
  getDailyChallengeQuestions
} from './data.js';
import { getLang, t, pick } from './i18n.js';
import {
  appState,
  uiState,
  appHooks,
  fetchTopicsCatalog,
  fetchTopicDetail,
  fetchPastPapersCatalog,
  getDailyGoalStats,
  incrementDailyGoal,
  syncProfileSafeUpdate,
  addMistake,
  saveLocalMistakes,
  getLevelInfo,
  getAggregatedStats,
  getUserRank,
  canInviteFriends,
  getMyReferralLink,
  renderProExpiryBanner,
  renderSkeletonView,
  showToast,
  openModal,
  closeModal,
  renderAppFooter
} from './state-utils.js';

let searchDebounceTimer = null;
let dailyQuestions = [];
let dailyIndex = 0;
let dailyScore = 0;
let dailyRemainingSec = 300; // 5 minutes
let dailyAnsweringLock = false;

let practicePage = 1;
const PRACTICE_PER_PAGE = 10;
let topicTierFilter = 'all';     // 'all' | 'free' | 'pro'
let topicSubjectFilter = 'all';  // 'all' | 'iq' | 'gk' | 'language' | 'special'
let theoryFontLarge = false;

// 3D Flashcard Active Recall Runtime State (per opened topic)
let fcState = {
  topicId: null,
  cards: [],
  queue: [],
  mastered: [],
  isFlipped: false,
  rewardClaimed: false
};

const SUBJECT_BADGE_MAP = {
  iq: {
    icon: '🧠', si: 'IQ', en: 'IQ', ta: 'IQ',
    cls: 'bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300 border border-sky-300/60 dark:border-sky-400/30'
  },
  gk: {
    icon: '🌍', si: 'GK', en: 'GK', ta: 'GK',
    cls: 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-300/60 dark:border-emerald-400/30'
  },
  language: {
    icon: '✍️', si: 'භාෂාව', en: 'Language', ta: 'மொழி',
    cls: 'bg-fuchsia-100 dark:bg-fuchsia-500/20 text-fuchsia-800 dark:text-fuchsia-300 border border-fuchsia-300/60 dark:border-fuchsia-400/30'
  },
  special: {
    icon: '🏛️', si: 'විශේෂ', en: 'Special', ta: 'சிறப்பு',
    cls: 'bg-orange-100 dark:bg-orange-500/20 text-orange-800 dark:text-orange-300 border border-orange-300/60 dark:border-orange-400/30'
  }
};

function lbl(si, en, ta) {
  const l = getLang();
  return l === 'en' ? en : (l === 'ta' ? ta : si);
}

function formatDailyTimer(sec) {
  const safe = Math.max(0, sec);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getEffectiveTopicsCatalog() {
  if (appState.topicsLoadedFromDb && appState.topicsCatalog.length > 0) {
    return appState.topicsCatalog;
  }
  return IQ_TOPICS.map((item, idx) => ({
    id: item.id,
    sortOrder: idx + 1,
    subject: item.subject || 'iq',
    icon: item.icon,
    isPro: item.isPro,
    title: item.title,
    subtitle: item.subtitle,
    keywords: item.keywords,
    updated: item.updated,
    practiceCount: item.practice.length
  }));
}

function getLoadedTopicObject(topicId) {
  return appState.topicDetailsCache[topicId]
    || IQ_TOPICS.find(item => item.id === topicId)
    || null;
}

function getDynamicTheorySubtitle(count) {
  return lbl(`පාඩම් ${count} සහ පෙරහුරු`, `${count} Lessons & Practice`, `${count} பாடங்கள் & பயிற்சிகள்`);
}

function extractTopicFlashcards(topic) {
  if (!topic) return [];
  const cards = [];
  if (Array.isArray(topic.flashcards)) {
    cards.push(...topic.flashcards);
  }
  if (Array.isArray(topic.theory)) {
    topic.theory.forEach(item => {
      if (item && item.type === 'flashcards' && Array.isArray(item.cards)) {
        cards.push(...item.cards);
      }
    });
  }
  return cards.filter(c => c && c.front && c.back);
}

function initFlashcardsForTopic(topic, forceReset = false) {
  const cards = extractTopicFlashcards(topic);
  if (!forceReset && fcState.topicId === topic?.id && fcState.cards.length === cards.length) {
    return;
  }
  fcState = {
    topicId: topic?.id || null,
    cards,
    queue: cards.map((_, i) => i),
    mastered: [],
    isFlipped: false,
    rewardClaimed: false
  };
}

export function setPracticePage(page) {
  practicePage = Math.max(1, Number(page) || 1);
  appHooks.renderApp();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
window.setPracticePage = setPracticePage;

export function setTopicTierFilter(tier) {
  topicTierFilter = ['all', 'free', 'pro'].includes(tier) ? tier : 'all';
  appHooks.renderApp();
}
window.setTopicTierFilter = setTopicTierFilter;

export function setTopicSubjectFilter(sub) {
  topicSubjectFilter = ['all', 'iq', 'gk', 'language', 'special'].includes(sub) ? sub : 'all';
  appHooks.renderApp();
}
window.setTopicSubjectFilter = setTopicSubjectFilter;

export function resetTopicFilters() {
  topicTierFilter = 'all';
  topicSubjectFilter = 'all';
  uiState.topicSearchQuery = '';
  appHooks.renderApp();
}
window.resetTopicFilters = resetTopicFilters;

export function toggleTheoryFont() {
  const prevY = window.scrollY;
  theoryFontLarge = !theoryFontLarge;
  appHooks.renderApp();
  window.scrollTo(0, prevY);
}
window.toggleTheoryFont = toggleTheoryFont;

export function filterTheoryTable(tableIdx, query) {
  const tbody = document.getElementById(`theory-table-body-${tableIdx}`);
  const countEl = document.getElementById(`theory-table-count-${tableIdx}`);
  if (!tbody) return;

  const q = String(query || '').trim().toLowerCase();
  const rows = tbody.querySelectorAll('tr');
  let visible = 0;

  rows.forEach(tr => {
    const text = (tr.dataset.search || tr.textContent || '').toLowerCase();
    const match = !q || text.includes(q);
    tr.style.display = match ? '' : 'none';
    if (match) visible++;
  });

  if (countEl) {
    countEl.textContent = `${visible} / ${rows.length}`;
  }
}
window.filterTheoryTable = filterTheoryTable;

/*************************************************************************
 * 1. EYE-COMFORT TRILINGUAL DASHBOARD + PAST PAPERS & MODEL PAPERS HUB
 *************************************************************************/
export function renderDashboard() {
  if (appState.session) {
    if (!appState.pastPapersCatalogAttempted) {
      fetchPastPapersCatalog().then(() => {
        if (appState.pastPapersCatalog.length > 0) appHooks.renderApp();
      });
    }
    if (!appState.topicsCatalogAttempted) {
      fetchTopicsCatalog().then(() => {
        if (appState.topicsLoadedFromDb) appHooks.renderApp();
      });
    }
  }

  const lvl = getLevelInfo(appState.user.xp);
  const rank = getUserRank();
  const examPapers = getPapersForExam(appState.user.targetExam);
  const quickPaper = examPapers[0];
  const quickPaperId = quickPaper ? quickPaper.id : 'paper_01';
  const examLabel = getExamLabel(appState.user.targetExam);
  const totalLessons = getEffectiveTopicsCatalog().length;

  const catalogList = appState.pastPapersCatalog || [];
  const pastPapersCount = catalogList.filter(p => p.paperType === 'past_paper' && p.questionCount > 0).length;
  const modelPapersCount = catalogList.filter(p => p.paperType === 'model_paper' && p.questionCount > 0).length;
  const dailyGoal = getDailyGoalStats();
  const goalComplete = dailyGoal.done >= dailyGoal.target;

  const pastPaperTitle = lbl('පසුගිය විභාග පත්‍ර', 'Past Exam Papers', 'கடந்தகால வினாத்தாள்கள்');
  const pastPaperSub = lbl(
    `පත්‍ර ${pastPapersCount} • Study & Exam ක්‍රම`,
    `${pastPapersCount} Papers • Study & Exam Mode`,
    `${pastPapersCount} வினாத்தாள்கள் • பயிற்சி & தேர்வு`
  );
  const dailyGoalLbl = lbl('අද පාඩම් ඉලක්කය', "Today's Study Goal", 'இன்றைய இலக்கு');
  const qUnit = lbl('ප්‍රශ්න', 'Qs', 'வினா');

  const planBadge = appState.user.plan === 'pro'
    ? `<span class="bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] font-extrabold px-2.5 py-1 rounded-full whitespace-nowrap">${escapeHtml(t('pro_active'))}</span>`
    : appState.user.plan === 'pending'
    ? `<span class="bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10px] font-extrabold px-2.5 py-1 rounded-full whitespace-nowrap">${escapeHtml(t('slip_pending'))}</span>`
    : `<span class="bg-white/10 border border-white/20 text-slate-200 text-[10px] font-extrabold px-2.5 py-1 rounded-full whitespace-nowrap">${escapeHtml(t('free_account'))}</span>`;

  return `
    <div class="p-4 sm:p-5 pb-32 space-y-4 animate-fade-up">
      ${renderProExpiryBanner()}

      <!-- Eye-Comfort Hero Welcome + Daily Study Goal -->
      <section class="hero-banner rounded-3xl p-4 sm:p-5 text-slate-100">
        <div class="relative z-10 space-y-3.5">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0 flex-1">
              <p class="text-[11px] font-medium text-slate-300">${escapeHtml(t('welcome'))} 👋</p>
              <h1 class="text-xl sm:text-2xl font-extrabold tracking-tight text-white truncate">${escapeHtml(appState.user.nickname)}</h1>
            </div>
            <div class="text-right flex flex-col items-end gap-1.5 shrink-0">
              ${planBadge}
              <div class="inline-flex items-center gap-1 bg-orange-500/20 border border-orange-400/35 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-orange-200 whitespace-nowrap">
                <span>🔥</span><span>${appState.user.streak} ${escapeHtml(t('streak_days'))}</span>
              </div>
            </div>
          </div>

          <!-- Full-Width Friendly Target Exam Selector Pill -->
          <div>
            <button onclick="openEditProfileModal()"
              class="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/15 border border-amber-400/35 rounded-full px-3 py-1 text-[11px] font-bold text-amber-200 transition max-w-full">
              <span class="truncate">🎯 ${escapeHtml(examLabel)}</span>
              <span class="opacity-80 text-[10px] shrink-0">✎</span>
            </button>
          </div>

          <!-- Dual Progress: Level XP + Today's Study Goal -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div class="bg-slate-950/50 border border-white/10 rounded-2xl p-3">
              <div class="flex items-center justify-between text-[11px] mb-1.5 gap-2">
                <span class="font-extrabold text-amber-300 truncate">Lv.${lvl.level} • ${lvl.title}</span>
                <span class="font-bold text-slate-300 whitespace-nowrap">${appState.user.xp} / ${lvl.nextXp} XP</span>
              </div>
              <div class="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div class="h-full bg-amber-400 rounded-full transition-all duration-500" style="width: ${lvl.pct}%"></div>
              </div>
            </div>

            <div class="bg-slate-950/50 border ${goalComplete ? 'border-emerald-400/45' : 'border-white/10'} rounded-2xl p-3">
              <div class="flex items-center justify-between text-[11px] mb-1.5 gap-2">
                <span class="font-extrabold text-emerald-300 truncate">
                  ${goalComplete ? '✅' : '🎯'} ${escapeHtml(dailyGoalLbl)}
                </span>
                <span class="font-bold ${goalComplete ? 'text-emerald-300' : 'text-slate-300'} whitespace-nowrap">
                  ${dailyGoal.done} / ${dailyGoal.target} ${escapeHtml(qUnit)}
                </span>
              </div>
              <div class="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div class="h-full bg-emerald-400 rounded-full transition-all duration-500" style="width: ${dailyGoal.pct}%"></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Soft Eye-Comfort Quick Diagnostic Card -->
      <button onclick="startExam('${escapeHtml(quickPaperId)}')"
        class="action-tile w-full text-left bg-amber-50 dark:bg-slate-900/90 border border-amber-400/60 dark:border-amber-400/40 hover:border-amber-500 rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3">
        <div class="min-w-0">
          <span class="inline-block bg-amber-500/20 text-amber-900 dark:text-amber-300 border border-amber-400/30 text-[10px] font-extrabold px-2 py-0.5 rounded-md mb-1 truncate max-w-full">
            ${escapeHtml(t('diag_badge'))} • ${escapeHtml(examLabel)}
          </span>
          <div class="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 leading-snug">
            ${escapeHtml(lbl('⚡ විනාඩි 10 ක්ෂණික මට්ටම් පරීක්ෂාව', '⚡ 10-Min Quick Diagnostic Test', '⚡ 10 நிமிட விரைவு நிலைச் சோதனை'))}
          </div>
          <div class="text-[11px] text-slate-600 dark:text-slate-400 font-medium mt-0.5">${escapeHtml(t('start_diag_sub'))}</div>
        </div>
        <div class="w-10 h-10 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center font-extrabold text-base shrink-0 shadow">▶</div>
      </button>

      <!-- 6-Tile All-in-One Practice Hub -->
      <section class="space-y-2.5">
        <div class="flex items-center justify-between">
          <h2 class="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">${escapeHtml(t('quick_actions'))}</h2>
          <button onclick="openProgressModal()" class="text-[11px] font-bold text-amber-700 dark:text-amber-300 hover:underline flex items-center gap-1">
            <span>${escapeHtml(t('view_progress_btn'))}</span>
            <span>→</span>
          </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <!-- 1. Subject Lessons & Smart Notes -->
          <button onclick="navigateTo('theory')" class="action-tile text-left surface-card hover:border-amber-400 rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-400/15 border border-amber-300 dark:border-amber-400/30 flex items-center justify-center text-xl shrink-0">📖</div>
              <div class="min-w-0">
                <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">${escapeHtml(lbl('විෂය පාඩම් & සටහන්', 'Subject Lessons & Notes', 'பாடங்கள் & குறிப்புகள்'))}</h3>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${escapeHtml(getDynamicTheorySubtitle(totalLessons))}</p>
              </div>
            </div>
            <span class="text-slate-400 text-lg shrink-0">›</span>
          </button>

          <!-- 2. Official Past Exam Papers -->
          <button onclick="openPastPapersHub('ALL')" class="action-tile text-left surface-card hover:border-indigo-400 rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-11 h-11 rounded-2xl bg-indigo-100 dark:bg-indigo-500/20 border border-indigo-300 dark:border-indigo-400/35 flex items-center justify-center text-xl shrink-0">📜</div>
              <div class="min-w-0">
                <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <span class="truncate">${escapeHtml(pastPaperTitle)}</span>
                  <span class="text-[9px] font-extrabold bg-indigo-500 text-white px-1.5 py-0.5 rounded-full shrink-0">NEW</span>
                </h3>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${escapeHtml(pastPaperSub)}</p>
              </div>
            </div>
            <span class="text-slate-400 text-lg shrink-0">›</span>
          </button>

          <!-- 3. Daily 5-Min Challenge -->
          <button onclick="openDailyChallengeModal()" class="action-tile text-left surface-card hover:border-sky-400 rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-11 h-11 rounded-2xl bg-sky-100 dark:bg-sky-500/20 border border-sky-300 dark:border-sky-400/30 flex items-center justify-center text-xl shrink-0">⚡</div>
              <div class="min-w-0">
                <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <span class="truncate">${escapeHtml(t('daily_card_title'))}</span>
                  ${appState.user.dailyChallengeDone
                    ? `<span class="text-[10px] bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded-full shrink-0">✓</span>`
                    : `<span class="text-[10px] bg-amber-100 dark:bg-amber-400/20 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 rounded-full shrink-0">🔥</span>`}
                </h3>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  ${appState.user.dailyChallengeDone ? escapeHtml(t('daily_done_badge')) : escapeHtml(t('daily_card_sub'))}
                </p>
              </div>
            </div>
            <span class="text-slate-400 text-lg shrink-0">›</span>
          </button>

          <!-- 4. Mistake Bank -->
          <button onclick="openMistakeBankModal(1)" class="action-tile text-left surface-card hover:border-red-400 rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-11 h-11 rounded-2xl bg-red-100 dark:bg-red-500/15 border border-red-300 dark:border-red-400/30 flex items-center justify-center text-xl shrink-0">🧠</div>
              <div class="min-w-0">
                <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <span class="truncate">${escapeHtml(t('mistake_card_title'))}</span>
                  <span class="text-[10px] font-extrabold ${appState.mistakeBank.length > 0 ? 'bg-red-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'} px-2 py-0.5 rounded-full shrink-0">${appState.mistakeBank.length}</span>
                </h3>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${escapeHtml(t('mistake_card_sub'))}</p>
              </div>
            </div>
            <span class="text-slate-400 text-lg shrink-0">›</span>
          </button>

          <!-- 5. Model Papers (Full-Screen Exam Hall) -->
          <button onclick="openModelPapersHub('ALL')" class="action-tile text-left surface-card hover:border-teal-400 rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-11 h-11 rounded-2xl bg-teal-100 dark:bg-teal-500/15 border border-teal-300 dark:border-teal-400/30 flex items-center justify-center text-xl shrink-0">📝</div>
              <div class="min-w-0">
                <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">${escapeHtml(lbl('ආදර්ශ ප්‍රශ්න පත්‍ර', 'Model Papers', 'மாதிரி வினாத்தாள்கள்'))}</h3>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${escapeHtml(lbl(`පත්‍ර ${modelPapersCount} • පෙරහුරු විභාග ශාලාව`, `${modelPapersCount} Papers • Practice Exam Hall`, `${modelPapersCount} தாள்கள் • பயிற்சித் தேர்வு`))}</p>
              </div>
            </div>
            <span class="text-slate-400 text-lg shrink-0">›</span>
          </button>

          <!-- 6. Weekly Scoreboard -->
          <button onclick="navigateTo('ranks')" class="action-tile text-left surface-card hover:border-emerald-400 rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-11 h-11 rounded-2xl bg-emerald-100 dark:bg-emerald-500/15 border border-emerald-300 dark:border-emerald-400/30 flex items-center justify-center text-xl shrink-0">🏆</div>
              <div class="min-w-0">
                <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">${escapeHtml(t('rank_card_title'))}</h3>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${escapeHtml(t('rank_card_sub'))}: #${rank}</p>
              </div>
            </div>
            <span class="text-slate-400 text-lg shrink-0">›</span>
          </button>
        </div>
      </section>

      <!-- Paid PRO: Referral Card | Free: All-in-One PRO Unlock Card -->
      ${canInviteFriends() ? `
        <button onclick="openReferralModal()"
          class="action-tile w-full text-left bg-gradient-to-r from-emerald-600/15 via-teal-500/10 to-amber-500/15 dark:from-emerald-950/70 dark:via-slate-900 dark:to-amber-950/50 border border-emerald-400/40 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="text-xs sm:text-sm font-extrabold text-emerald-900 dark:text-emerald-300 leading-snug">
              ${escapeHtml(t('ref_card_title'))}
            </div>
            <p class="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
              ${escapeHtml(t('ref_card_sub'))}
            </p>
          </div>
          <span class="shrink-0 whitespace-nowrap bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold px-3 py-2 rounded-xl shadow">
            ${escapeHtml(t('ref_card_cta'))}
          </span>
        </button>
      ` : appState.user.plan !== 'pro' ? `
        <button onclick="navigateTo('pro')"
          class="action-tile w-full text-left bg-amber-50 dark:bg-slate-900/90 border border-amber-400/45 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="text-xs sm:text-sm font-extrabold text-amber-900 dark:text-amber-300 leading-snug">
              👑 ${escapeHtml(lbl('සියලුම Past Papers, ආදර්ශ පත්‍ර සහ PRO පාඩම් අගුළු හරින්න', 'Unlock All Past Papers, Model Papers & PRO Lessons', 'அனைத்து Past Papers, மாதிரித் தாள்கள் & PRO பாடங்களைத் திறக்கவும்'))}
            </div>
            <p class="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
              ${escapeHtml(lbl('SLAS • MSO • සුරාබදු • පුස්තකාල • IRD සම්පූර්ණ විවරණ සමඟ', 'SLAS • MSO • Excise • Librarian • IRD with full explanations', 'SLAS • MSO • மதுவரி • நூலகர் • IRD முழு விளக்கங்களுடன்'))}
            </p>
          </div>
          <span class="shrink-0 whitespace-nowrap bg-amber-400 text-slate-950 text-[11px] font-extrabold px-3 py-2 rounded-xl">
            ${escapeHtml(lbl('PRO ගන්න →', 'Upgrade →', 'PRO →'))}
          </span>
        </button>
      ` : ''}

      ${renderAppFooter()}
    </div>
  `;
}

/*************************************************************************
 * 2. SEPARATED PROGRESS & DETAILS MODAL
 *************************************************************************/
export function openProgressModal() {
  const stats = getAggregatedStats();
  const rank = getUserRank();
  const lvl = getLevelInfo(appState.user.xp);
  const recent = appState.completedPapers.slice(0, 4);

  openModal(`
    <div class="p-5 flex flex-col max-h-[86vh] space-y-4">
      <div class="flex items-center justify-between shrink-0">
        <h3 class="text-base font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('progress_modal_title'))}</h3>
        <button onclick="closeModal()" aria-label="${escapeHtml(t('close'))}" class="text-slate-400 hover:text-slate-900 dark:hover:text-white text-xl">✕</button>
      </div>

      <div class="overflow-y-auto space-y-4 pr-1">
        <div class="grid grid-cols-2 gap-2.5">
          <div class="surface-subtle rounded-2xl p-3">
            <div class="text-[11px] text-slate-500 dark:text-slate-400">${escapeHtml(t('stat_papers'))}</div>
            <div class="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">${stats.count}</div>
          </div>
          <div class="surface-subtle rounded-2xl p-3">
            <div class="text-[11px] text-slate-500 dark:text-slate-400">${escapeHtml(t('stat_accuracy'))}</div>
            <div class="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">${stats.accuracy}%</div>
          </div>
          <div class="surface-subtle rounded-2xl p-3">
            <div class="text-[11px] text-slate-500 dark:text-slate-400">${escapeHtml(t('stat_speed'))}</div>
            <div class="text-xl font-extrabold ${stats.avgSpeed > 55 ? 'text-amber-600 dark:text-amber-400' : 'text-sky-600 dark:text-sky-400'} mt-0.5">
              ${stats.avgSpeed > 0 ? stats.avgSpeed + 's' : '--'}
            </div>
          </div>
          <div class="surface-subtle rounded-2xl p-3">
            <div class="text-[11px] text-slate-500 dark:text-slate-400">${escapeHtml(t('stat_rank'))}</div>
            <div class="text-xl font-extrabold text-amber-600 dark:text-gold-400 mt-0.5">#${rank}</div>
          </div>
        </div>

        <div class="surface-subtle rounded-2xl p-3.5 text-xs space-y-1">
          <div class="font-extrabold text-slate-900 dark:text-white">Level ${lvl.level} • ${lvl.title} (${appState.user.xp} XP)</div>
          <div class="text-slate-500 dark:text-slate-400">🎯 ${escapeHtml(getExamLabel(appState.user.targetExam))} • ${escapeHtml(appState.user.planLabel)}</div>
        </div>

        ${recent.length > 0 ? `
          <div class="space-y-2">
            <div class="text-xs font-extrabold text-slate-500 dark:text-slate-400">${escapeHtml(t('recent_papers_title'))}</div>
            ${recent.map(r => `
              <div class="surface-subtle rounded-xl px-3 py-2 flex items-center justify-between text-xs gap-2">
                <div class="min-w-0">
                  <div class="font-bold text-slate-900 dark:text-white truncate">${escapeHtml(pick(r.title))}</div>
                  <div class="text-[10px] text-slate-500 dark:text-slate-400">${escapeHtml(r.date)} • ${r.avgSpeed}s/q</div>
                </div>
                <span class="font-extrabold text-emerald-600 dark:text-emerald-400 shrink-0">${r.pct}%</span>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <div class="grid grid-cols-2 gap-2">
          <button onclick="openFaqModal()" class="surface-subtle hover:border-amber-400 text-xs font-bold text-amber-700 dark:text-gold-400 py-2.5 rounded-xl transition">
            ❓ FAQ →
          </button>
          <button onclick="openFeedbackModal('suggestion', '')" class="surface-subtle hover:border-emerald-400 text-xs font-bold text-emerald-700 dark:text-emerald-400 py-2.5 rounded-xl transition">
            ${escapeHtml(t('feedback_btn'))}
          </button>
        </div>
      </div>

      <button onclick="closeModal()" class="w-full gold-gradient text-midnight-950 font-extrabold text-xs py-2.5 rounded-xl shrink-0">
        ${escapeHtml(t('close'))}
      </button>
    </div>
  `);
}

/*************************************************************************
 * 3. CLEAN PROFILE & TARGET EXAM EDIT MODAL (UNIQUE NICKNAME GUARD)
 *************************************************************************/
export function openEditProfileModal() {
  const normalizedExam = String(appState.user.targetExam || 'General IQ').replace(/\s*2026\s*/g, '').trim();
  const currentExam = EXAM_OPTIONS.includes(normalizedExam) ? normalizedExam : 'General IQ';

  openModal(`
    <div class="p-5 space-y-3.5">
      <div class="flex items-center justify-between">
        <h3 class="text-base font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('edit_profile_title'))}</h3>
        <button onclick="closeModal()" aria-label="${escapeHtml(t('close'))}" class="text-slate-400 hover:text-slate-900 dark:hover:text-white text-xl">✕</button>
      </div>
      <div>
        <label for="edit-nick" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">${escapeHtml(t('nickname_label'))}</label>
        <input id="edit-nick" type="text" maxlength="32" value="${escapeHtml(appState.user.nickname)}"
          class="w-full bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none" />
      </div>
      <div>
        <label for="edit-phone" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">${escapeHtml(t('phone_label'))}</label>
        <input id="edit-phone" type="tel" maxlength="15" value="${escapeHtml(appState.user.phone)}" placeholder="07X XXX XXXX"
          class="w-full bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none" />
      </div>
      <div>
        <label for="edit-exam" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">${escapeHtml(t('exam_label'))}</label>
        <select id="edit-exam"
          class="w-full bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none">
          ${EXAM_OPTIONS.map(ex => `<option value="${escapeHtml(ex)}" ${currentExam === ex ? 'selected' : ''}>${escapeHtml(getExamLabel(ex))}</option>`).join('')}
        </select>
      </div>
      <button id="save-profile-btn" onclick="saveProfileEdits()" class="w-full gold-gradient text-midnight-950 font-extrabold text-sm py-3 rounded-xl shadow disabled:opacity-50">
        ${escapeHtml(t('save'))}
      </button>
    </div>
  `);
}

export async function saveProfileEdits() {
  const btn = document.getElementById('save-profile-btn');
  const nick = ((document.getElementById('edit-nick')?.value || '').trim() || appState.user.nickname).slice(0, 32);
  const phone = (document.getElementById('edit-phone')?.value || '').replace(/[^0-9+\s-]/g, '').trim().slice(0, 15);
  const examSelect = document.getElementById('edit-exam')?.value;
  const exam = EXAM_OPTIONS.includes(examSelect) ? examSelect : 'General IQ';

  if (btn) {
    btn.disabled = true;
    btn.textContent = '...';
  }

  const { data: isAvail } = await sb.rpc('check_nickname_available', {
    p_nickname: nick,
    p_exclude_uid: appState.user.id
  });
  if (isAvail === false) {
    showToast('මෙම Nickname එක දැනටමත් භාවිතයේ ඇත. කරුණාකර වෙනත් නමක් යොදන්න.', 'error', 4000);
    if (btn) {
      btn.disabled = false;
      btn.textContent = t('save');
    }
    return;
  }

  const res = await syncProfileSafeUpdate({
    nickname: nick,
    phone: phone || null,
    target_exam: exam
  });

  if (!res.ok) {
    if (btn) {
      btn.disabled = false;
      btn.textContent = t('save');
    }
    return;
  }

  appState.user.nickname = res.data?.nickname || nick;
  appState.user.phone = res.data?.phone || phone;
  appState.user.targetExam = res.data?.target_exam || exam;

  closeModal();
  showToast(t('profile_saved'), 'success');
  appHooks.renderApp();
}

/*************************************************************************
 * 4. DAILY 5-MINUTE CHALLENGE (5 TRILINGUAL QUESTIONS + REAL STREAK RPC)
 *************************************************************************/
export function openDailyChallengeModal() {
  if (uiState.dailyTimerInterval) {
    clearInterval(uiState.dailyTimerInterval);
    uiState.dailyTimerInterval = null;
  }

  dailyQuestions = getDailyChallengeQuestions();
  dailyIndex = 0;
  dailyScore = 0;
  dailyRemainingSec = 300; // 5 minutes
  dailyAnsweringLock = false;

  renderDailyStep();

  uiState.dailyTimerInterval = setInterval(() => {
    dailyRemainingSec--;
    const timerEl = document.getElementById('daily-timer-display');
    if (timerEl) {
      timerEl.textContent = formatDailyTimer(dailyRemainingSec);
      if (dailyRemainingSec <= 60) {
        timerEl.classList.add('text-red-500', 'animate-pulse');
      }
    }

    if (dailyRemainingSec <= 0) {
      clearInterval(uiState.dailyTimerInterval);
      uiState.dailyTimerInterval = null;
      showToast(t('daily_time_up'), 'info', 2500);
      finishDailyChallenge();
    }
  }, 1000);
}

function renderDailyStep() {
  const q = dailyQuestions[dailyIndex];
  if (!q) return;
  dailyAnsweringLock = false;

  const pct = Math.round(((dailyIndex + 1) / dailyQuestions.length) * 100);

  openModal(`
    <div class="p-5 space-y-3.5">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-extrabold text-amber-700 dark:text-gold-400">
          ${escapeHtml(t('daily_modal_title'))} (${dailyIndex + 1}/${dailyQuestions.length})
        </span>
        <div class="flex items-center gap-2">
          <span id="daily-timer-display" class="text-xs font-mono font-extrabold px-2.5 py-1 rounded-lg surface-subtle ${dailyRemainingSec <= 60 ? 'text-red-500 animate-pulse' : 'text-slate-900 dark:text-white'}">
            ⏱️ ${formatDailyTimer(dailyRemainingSec)}
          </span>
          <button onclick="closeModal()" aria-label="${escapeHtml(t('close'))}" class="text-slate-400 hover:text-slate-900 dark:hover:text-white text-lg">✕</button>
        </div>
      </div>

      <div class="w-full h-1.5 bg-slate-200 dark:bg-midnight-950 rounded-full overflow-hidden">
        <div class="h-full gold-gradient transition-all duration-300" style="width: ${pct}%"></div>
      </div>

      <div class="text-[10px] font-extrabold text-amber-800 dark:text-gold-400 bg-amber-100 dark:bg-gold-400/15 px-2.5 py-0.5 rounded-full inline-block">
        ${escapeHtml(pick(q.topic))}
      </div>

      <p class="text-sm font-bold text-slate-900 dark:text-white leading-relaxed">${escapeHtml(pick(q.q))}</p>

      <div class="space-y-2.5">
        ${q.options.map((opt, idx) => `
          <button onclick="answerDaily(${idx})" class="w-full text-left surface-subtle hover:border-amber-500 dark:hover:border-gold-400 rounded-xl px-4 py-3 text-sm text-slate-800 dark:text-slate-100 transition">
            <span class="font-extrabold text-amber-700 dark:text-gold-400 mr-2">${['A', 'B', 'C', 'D'][idx]}.</span> ${escapeHtml(pick(opt))}
          </button>
        `).join('')}
      </div>
    </div>
  `);
}

export function answerDaily(selectedIdx) {
  if (dailyAnsweringLock) return;
  const q = dailyQuestions[dailyIndex];
  if (!q) return;
  dailyAnsweringLock = true;

  incrementDailyGoal(1);
  if (selectedIdx === q.correct) dailyScore++;
  else addMistake(q);

  dailyIndex++;
  if (dailyIndex < dailyQuestions.length) {
    renderDailyStep();
  } else {
    finishDailyChallenge();
  }
}

async function finishDailyChallenge() {
  if (uiState.dailyTimerInterval) {
    clearInterval(uiState.dailyTimerInterval);
    uiState.dailyTimerInterval = null;
  }

  let xpEarned = 0;
  let newStreak = appState.user.streak || 1;
  let alreadyDone = appState.user.dailyChallengeDone;

  try {
    const { data, error } = await sb.rpc('complete_daily_challenge', {
      p_score: dailyScore,
      p_total: dailyQuestions.length
    });
    if (error) throw error;

    if (data?.ok) {
      xpEarned = Number(data.xp_earned) || 0;
      newStreak = Number(data.streak) || 1;
      alreadyDone = Boolean(data.already_done);
      appState.user.xp = Number(data.total_xp) || (appState.user.xp + xpEarned);
      appState.user.streak = newStreak;
      appState.user.dailyChallengeDone = true;
      appHooks.updateHeaderUI();
    }
  } catch (err) {
    console.error('Daily challenge RPC error:', err);
    const fallbackXp = appState.user.dailyChallengeDone ? 15 : 50 + dailyScore * 10;
    const res = await syncProfileSafeUpdate({ xp_points: appState.user.xp + fallbackXp });
    if (res.ok) {
      xpEarned = fallbackXp;
      appState.user.xp += fallbackXp;
      appState.user.dailyChallengeDone = true;
      appHooks.updateHeaderUI();
    }
  }

  const shareLink = getMyReferralLink();
  const shareTail = canInviteFriends()
    ? t('ref_wa_text', { link: shareLink })
    : `IQ Guru 👉 ${shareLink}`;
  const shareText = `⚡ ${t('daily_complete_title')} ${dailyScore}/${dailyQuestions.length} • 🔥 ${newStreak} ${t('streak_days')}! ${shareTail}`;
  const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  openModal(`
    <div class="p-6 text-center space-y-3">
      <div class="text-4xl">🔥</div>
      <h3 class="text-lg font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('daily_complete_title'))}</h3>
      <p class="text-sm text-slate-600 dark:text-slate-300">
        ${escapeHtml(t('daily_score_msg', { score: dailyScore, total: dailyQuestions.length }))}
      </p>

      <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
        <span class="bg-orange-100 dark:bg-orange-500/20 border border-orange-400 text-orange-800 dark:text-orange-300 font-extrabold text-xs px-3.5 py-1.5 rounded-full">
          ${escapeHtml(t('daily_streak_msg', { streak: newStreak }))}
        </span>
        <span class="bg-amber-100 dark:bg-gold-400/20 border border-amber-400 text-amber-800 dark:text-gold-300 font-extrabold text-xs px-3.5 py-1.5 rounded-full">
          ⚡ +${xpEarned} XP
        </span>
      </div>

      ${alreadyDone ? `<p class="text-[11px] text-slate-500 dark:text-slate-400">${escapeHtml(t('daily_already_done_note'))}</p>` : ''}

      <div class="space-y-2 pt-2">
        <a href="${waUrl}" target="_blank" rel="noopener noreferrer"
          class="block w-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs py-3 rounded-xl shadow transition">
          ${escapeHtml(t('share_daily_wa'))}
        </a>
        <button onclick="closeModal(); renderApp();" class="w-full gold-gradient text-midnight-950 font-extrabold text-sm py-3 rounded-xl">
          ${escapeHtml(t('nav_home'))}
        </button>
      </div>
    </div>
  `);
}

/*************************************************************************
 * 5. TRILINGUAL SMART MISTAKE BANK
 *************************************************************************/
export function openMistakeBankModal(page = 1) {
  uiState.mistakePage = page;
  const total = appState.mistakeBank.length;

  if (total === 0) {
    openModal(`
      <div class="p-6 text-center">
        <div class="text-4xl mb-2">🌟</div>
        <h3 class="text-base font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('mistake_empty_title'))}</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1.5">${escapeHtml(t('mistake_empty_sub'))}</p>
        <button onclick="closeModal()" class="mt-5 w-full surface-subtle text-slate-800 dark:text-white text-sm font-bold py-2.5 rounded-xl">${escapeHtml(t('close'))}</button>
      </div>
    `);
    return;
  }

  const totalPages = Math.max(1, Math.ceil(total / uiState.MISTAKES_PER_PAGE));
  if (uiState.mistakePage > totalPages) uiState.mistakePage = totalPages;
  const start = (uiState.mistakePage - 1) * uiState.MISTAKES_PER_PAGE;
  const pageItems = appState.mistakeBank.slice(start, start + uiState.MISTAKES_PER_PAGE);

  openModal(`
    <div class="p-5 flex flex-col max-h-[86vh]">
      <div class="flex items-center justify-between mb-3 shrink-0">
        <div>
          <h3 class="text-base font-extrabold text-slate-900 dark:text-white">🧠 ${escapeHtml(t('mistake_card_title'))} (${total})</h3>
          <p class="text-[11px] text-slate-500 dark:text-slate-400">${escapeHtml(t('mistake_sub'))}</p>
        </div>
        <button onclick="closeModal()" aria-label="${escapeHtml(t('close'))}" class="text-slate-400 hover:text-slate-900 dark:hover:text-white text-lg">✕</button>
      </div>

      <div class="overflow-y-auto space-y-3 pr-1 flex-1">
        ${pageItems.map((q, localIdx) => {
          const globalIdx = start + localIdx;
          return `
            <div class="surface-subtle rounded-2xl p-3.5">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[10px] font-bold text-amber-800 dark:text-gold-400 bg-amber-100 dark:bg-gold-400/15 px-2 py-0.5 rounded">${escapeHtml(pick(q.topic))}</span>
                <button onclick="reportQuestionIssue('${escapeHtml(q.id)}')" class="text-[10px] font-semibold text-slate-400 hover:text-red-500 transition">
                  ${escapeHtml(t('report_q_btn'))}
                </button>
              </div>
              <p class="text-xs sm:text-sm font-bold text-slate-900 dark:text-white mt-2 mb-2.5 leading-relaxed">${escapeHtml(pick(q.q))}</p>
              <div class="grid grid-cols-2 gap-2">
                ${q.options.map((opt, oIdx) => `
                  <button onclick="retryMistake(${globalIdx}, ${oIdx})" class="text-left bg-white dark:bg-midnight-950 hover:border-amber-500 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-800 dark:text-slate-200 transition">
                    <span class="font-bold text-amber-700 dark:text-gold-400">${['A', 'B', 'C', 'D'][oIdx]}.</span> ${escapeHtml(pick(opt))}
                  </button>
                `).join('')}
              </div>
              <details class="mt-2.5">
                <summary class="text-[11px] text-sky-700 dark:text-sky-400 cursor-pointer font-bold">${escapeHtml(t('shortcut_label'))}</summary>
                <p class="text-[11px] text-slate-700 dark:text-slate-300 mt-1.5 bg-slate-100 dark:bg-midnight-950/70 p-2 rounded-lg">${escapeHtml(pick(q.explanation))}</p>
              </details>
            </div>
          `;
        }).join('')}
      </div>

      ${totalPages > 1 ? `
        <div class="flex items-center justify-between pt-3 mt-3 border-t border-slate-200 dark:border-slate-700 shrink-0 text-xs">
          <button ${uiState.mistakePage <= 1 ? 'disabled' : ''} onclick="openMistakeBankModal(${uiState.mistakePage - 1})"
            class="px-3 py-1.5 rounded-lg surface-subtle font-bold disabled:opacity-40">${escapeHtml(t('prev_page'))}</button>
          <span class="font-semibold text-slate-500 dark:text-slate-400">${escapeHtml(t('page_label'))} ${uiState.mistakePage} / ${totalPages}</span>
          <button ${uiState.mistakePage >= totalPages ? 'disabled' : ''} onclick="openMistakeBankModal(${uiState.mistakePage + 1})"
            class="px-3 py-1.5 rounded-lg surface-subtle font-bold disabled:opacity-40">${escapeHtml(t('next_page'))}</button>
        </div>
      ` : ''}
    </div>
  `);
}

export async function retryMistake(globalIdx, chosenIdx) {
  const q = appState.mistakeBank[globalIdx];
  if (!q) return;

  if (chosenIdx === q.correct) {
    appState.mistakeBank.splice(globalIdx, 1);
    saveLocalMistakes();

    const nextXp = appState.user.xp + 10;
    const res = await syncProfileSafeUpdate({ xp_points: nextXp });
    if (res.ok) {
      appState.user.xp = nextXp;
      appHooks.updateHeaderUI();
    }

    showToast(t('mistake_cleared'), 'success');
    openMistakeBankModal(uiState.mistakePage);
    appHooks.renderApp();
  } else {
    showToast(t('mistake_still_wrong'), 'error');
  }
}

/*************************************************************************
 * 6. LIVE SUPABASE TRILINGUAL SUBJECT THEORY & 3-STAGE STUDY ARENA
 *************************************************************************/
export function renderTheoryArena() {
  if (!appState.topicsCatalogAttempted && appState.session) {
    fetchTopicsCatalog().then(() => {
      if (appState.topicsLoadedFromDb) appHooks.renderApp();
    });
  }

  const catalog = getEffectiveTopicsCatalog();
  const isPro = appState.user.plan === 'pro';

  // Compute tier counts within the selected subject for accurate badges
  const subjectScoped = topicSubjectFilter === 'all'
    ? catalog
    : catalog.filter(item => (item.subject || 'iq') === topicSubjectFilter);

  const totalCount = subjectScoped.length;
  const freeCount = subjectScoped.filter(item => !item.isPro).length;
  const proCount = subjectScoped.filter(item => item.isPro).length;

  const allLbl = lbl('සියල්ල', 'All', 'அனைத்தும்');
  const unlockTitle = lbl(
    'සියලුම PRO පාඩම්, Past Papers සහ ආදර්ශ පත්‍ර අගුළු හරින්න',
    'Unlock all PRO Masterclasses, Past Papers & Model Papers',
    'அனைத்து PRO பாடங்கள், Past Papers & மாதிரித் தாள்களைத் திறக்கவும்'
  );
  const unlockCta = lbl('PRO ගන්න →', 'Upgrade →', 'PRO பெறுக →');

  return `
    <div class="p-4 sm:p-5 pb-32 space-y-4 animate-fade-up">
      <div>
        <h1 class="text-xl font-extrabold text-slate-900 dark:text-white">📖 ${escapeHtml(lbl('විෂය පාඩම් & සටහන්', 'Subject Lessons & Smart Notes', 'பாடங்கள் & குறிப்புகள்'))}</h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          ${escapeHtml(lbl(
            'කෙටි සටහන්, Smart වගු, 3D Flashcards සහ පෙරහුරු ප්‍රශ්න මඟින් පහසුවෙන් මතක තබාගන්න.',
            'Learn faster with Smart Notes, Searchable Tables, 3D Flashcards & Practice MCQs.',
            'குறிப்புகள், அட்டவணைகள், 3D Flashcards & பயிற்சி வினாக்கள் மூலம் எளிதாகக் கற்கலாம்.'
          ))}
        </p>
      </div>

      <div class="relative">
        <label for="topic-search-input" class="sr-only">Search Topics</label>
        <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">🔍</span>
        <input id="topic-search-input" type="search" value="${escapeHtml(uiState.topicSearchQuery)}" oninput="handleTopicSearchInput(this.value)"
          placeholder="${escapeHtml(lbl('පාඩමක් හෝ මාතෘකාවක් සොයන්න (අංක රටා, කාලීන, SAARC, ක්‍රීඩා...)', 'Search lessons (Series, Current Affairs, SAARC, Sports...)', 'பாடத்தைத் தேடுங்கள் (தொடர்கள், நடப்பு நிகழ்வுகள், விளையாட்டு...)'))}"
          class="w-full bg-white dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 focus:border-amber-500 dark:focus:border-gold-400 rounded-2xl pl-10 pr-4 py-3 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none shadow-sm" />
      </div>

      <!-- Wrapped Subject First -> Tier Second Filter Panel -->
      <div class="surface-card rounded-2xl p-3 space-y-2.5">
        <div class="flex flex-wrap items-center gap-1.5">
          ${[
            { id: 'all', icon: '📚', si: 'සියල්ල', en: 'All', ta: 'அனைத்தும்' },
            { id: 'iq', icon: '🧠', si: 'IQ', en: 'IQ', ta: 'IQ' },
            { id: 'gk', icon: '🌍', si: 'සාමාන්‍ය දැනීම', en: 'GK', ta: 'பொது அறிவு' },
            { id: 'language', icon: '✍️', si: 'භාෂාව', en: 'Language', ta: 'மொழி' },
            { id: 'special', icon: '🏛️', si: 'විශේෂ', en: 'Special', ta: 'சிறப்பு' }
          ].map(s => {
            const cnt = s.id === 'all'
              ? catalog.length
              : catalog.filter(item => (item.subject || 'iq') === s.id).length;
            const active = topicSubjectFilter === s.id;
            const isEmpty = cnt === 0 && s.id !== 'all';
            return `
              <button onclick="setTopicSubjectFilter('${s.id}')"
                class="px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${active
                  ? 'bg-sky-500 text-slate-950 border-sky-400 shadow-sm'
                  : isEmpty
                    ? 'bg-slate-100/50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 hover:border-slate-400'
                    : 'surface-subtle text-slate-700 dark:text-slate-200 hover:border-sky-400'}">
                ${s.icon} ${escapeHtml(lbl(s.si, s.en, s.ta))} (${cnt})
              </button>
            `;
          }).join('')}
        </div>

        <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/80 dark:border-slate-700/60">
          <button onclick="setTopicTierFilter('all')"
            class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition ${topicTierFilter === 'all' ? 'gold-gradient text-midnight-950 border-gold-400 shadow-sm' : 'surface-subtle text-slate-600 dark:text-slate-300 hover:border-amber-400'}">
            ${escapeHtml(allLbl)} (${totalCount})
          </button>
          <button onclick="setTopicTierFilter('free')"
            class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition ${topicTierFilter === 'free' ? 'bg-emerald-500 text-white border-emerald-400 shadow-sm' : 'surface-subtle text-emerald-700 dark:text-emerald-300 hover:border-emerald-400'}">
            FREE (${freeCount})
          </button>
          <button onclick="setTopicTierFilter('pro')"
            class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition ${topicTierFilter === 'pro' ? 'bg-amber-500 text-midnight-950 border-amber-400 shadow-sm' : 'surface-subtle text-amber-700 dark:text-gold-300 hover:border-amber-400'}">
            👑 PRO (${proCount})
          </button>
        </div>
      </div>

      ${!isPro && catalog.some(item => item.isPro) ? `
        <button onclick="navigateTo('pro')"
          class="action-tile w-full text-left bg-gradient-to-r from-amber-500/15 via-gold-400/10 to-emerald-500/15 dark:from-amber-500/15 dark:via-midnight-800 dark:to-emerald-950/60 border border-amber-400/50 rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="text-xl shrink-0">👑</span>
            <span class="text-xs font-extrabold text-amber-900 dark:text-gold-300 leading-snug">${escapeHtml(unlockTitle)}</span>
          </div>
          <span class="shrink-0 whitespace-nowrap gold-gradient text-midnight-950 text-[11px] font-extrabold px-3 py-1.5 rounded-xl shadow-sm">
            ${escapeHtml(unlockCta)}
          </span>
        </button>
      ` : ''}

      <div id="topics-list-container" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        ${renderFilteredTopicCards()}
      </div>

      ${renderAppFooter()}
    </div>
  `;
}

export function handleTopicSearchInput(val) {
  uiState.topicSearchQuery = val;
  if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(() => {
    const container = document.getElementById('topics-list-container');
    if (container) container.innerHTML = renderFilteredTopicCards();
  }, 220);
}

function renderFilteredTopicCards() {
  const isPro = appState.user.plan === 'pro';
  const q = uiState.topicSearchQuery.trim().toLowerCase();
  const catalog = getEffectiveTopicsCatalog();

  const filtered = catalog.filter(item => {
    if (topicSubjectFilter !== 'all' && (item.subject || 'iq') !== topicSubjectFilter) return false;
    if (topicTierFilter === 'free' && item.isPro) return false;
    if (topicTierFilter === 'pro' && !item.isPro) return false;
    if (!q) return true;
    const haystack = [
      pick(item.title),
      pick(item.subtitle),
      pick(item.updated),
      item.title?.si || '',
      item.title?.en || '',
      item.title?.ta || '',
      item.keywords || ''
    ].join(' ').toLowerCase();
    return haystack.includes(q);
  });

  if (filtered.length === 0) {
    const isEmptySubject = !q && topicSubjectFilter !== 'all';
    const msg = isEmptySubject
      ? lbl('මෙම විෂය කාණ්ඩය සඳහා පාඩම් ළඟදීම එක් කෙරේ.', 'Lessons for this subject are coming soon.', 'இந்தப் பாடத்திற்கான குறிப்புகள் விரைவில் இணைக்கப்படும்.')
      : t('no_results');
    return `
      <div class="sm:col-span-2 surface-subtle rounded-2xl p-6 text-center space-y-2.5">
        <div class="text-2xl">${isEmptySubject ? '📚' : '🔎'}</div>
        <p class="text-xs font-bold text-slate-700 dark:text-slate-300">${escapeHtml(msg)}</p>
        <button onclick="resetTopicFilters()"
          class="px-4 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-800 dark:text-amber-300 text-xs font-extrabold">
          ${escapeHtml(lbl('සියලු පාඩම් පෙන්වන්න', 'Show All Lessons', 'அனைத்துப் பாடங்களையும் காட்டு'))}
        </button>
      </div>
    `;
  }

  return filtered.map((topic, idx) => {
    const locked = topic.isPro && !isPro;
    const locTitle = pick(topic.title);
    const locSubTopics = pick(topic.updated);
    const safeTitleArg = escapeHtml(locTitle).replace(/'/g, "\\'");
    const qCount = Number(topic.practiceCount) || 0;
    const numStr = String(idx + 1).padStart(2, '0');
    const subKey = topic.subject || 'iq';
    const subBadge = SUBJECT_BADGE_MAP[subKey] || SUBJECT_BADGE_MAP.iq;

    return `
      <button onclick="${locked ? `promptProUpgrade('${safeTitleArg}')` : `openTopic('${escapeHtml(topic.id)}')`}"
        class="action-tile text-left surface-card rounded-2xl p-4 flex flex-col justify-between gap-3 ${locked ? 'opacity-90 hover:border-amber-400' : 'hover:border-amber-500 dark:hover:border-gold-400'}">
        <div class="flex items-start justify-between gap-2.5">
          <div class="flex items-start gap-3 min-w-0 flex-1">
            <div class="relative w-11 h-11 rounded-2xl ${locked ? 'bg-slate-200 dark:bg-slate-800' : 'bg-amber-100 dark:bg-gold-400/15'} flex items-center justify-center text-2xl shrink-0">
              <span>${locked ? '🔒' : topic.icon}</span>
              <span class="absolute -bottom-1.5 -right-1.5 bg-slate-900 dark:bg-midnight-950 text-gold-400 border border-slate-700 text-[9px] font-extrabold px-1.5 py-0.5 rounded-md leading-none">${numStr}</span>
            </div>
            <div class="min-w-0 flex-1 space-y-1">
              ${topicSubjectFilter === 'all' ? `
                <span class="inline-block text-[9px] font-extrabold px-1.5 py-0.5 rounded-md ${subBadge.cls}">${subBadge.icon} ${escapeHtml(lbl(subBadge.si, subBadge.en, subBadge.ta))}</span>
              ` : ''}
              <h2 class="text-sm font-extrabold text-slate-900 dark:text-white leading-snug line-clamp-2">${escapeHtml(locTitle)}</h2>
            </div>
          </div>
          ${topic.isPro
            ? `<span class="text-[10px] font-extrabold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-400/40 px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap">${locked ? escapeHtml(t('pro_badge')) : 'PRO ✓'}</span>`
            : `<span class="text-[10px] font-extrabold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap">${escapeHtml(t('free_badge'))}</span>`
          }
        </div>
        <div class="flex items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-slate-400 pt-2.5 border-t border-slate-200 dark:border-slate-700/60">
          <span class="min-w-0 flex-1 leading-snug line-clamp-2">📌 ${escapeHtml(locSubTopics)}</span>
          <span class="font-extrabold text-amber-700 dark:text-gold-400 whitespace-nowrap shrink-0">${escapeHtml(t('questions_label'))} ${qCount} →</span>
        </div>
      </button>
    `;
  }).join('');
}

export async function openTopic(topicId) {
  uiState.activeTopicId = topicId;
  uiState.activeTopicSubTab = 'theory';
  practicePage = 1;

  if (appState.topicDetailsCache[topicId]) {
    uiState.topicDetailLoading = false;
    initFlashcardsForTopic(appState.topicDetailsCache[topicId], true);
    appHooks.renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  uiState.topicDetailLoading = true;
  appHooks.renderApp();
  window.scrollTo({ top: 0, behavior: 'smooth' });

  const res = await fetchTopicDetail(topicId);
  uiState.topicDetailLoading = false;

  if (!res.ok) {
    const meta = getEffectiveTopicsCatalog().find(item => item.id === topicId);
    const title = meta ? pick(meta.title) : topicId;
    uiState.activeTopicId = null;
    appHooks.renderApp();

    if (res.reason === 'pro_required') {
      promptProUpgrade(title);
    } else {
      showToast('පාඩම පූරණය කිරීමේ දෝෂයකි. නැවත උත්සාහ කරන්න.', 'error', 3500);
    }
    return;
  }

  initFlashcardsForTopic(res.topic, true);
  appHooks.renderApp();
}

export function closeTopicDetail() {
  uiState.activeTopicId = null;
  uiState.topicDetailLoading = false;
  practicePage = 1;
  appHooks.renderApp();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

export function setTopicSubTab(tab) {
  const allowed = ['theory', 'flashcards', 'practice'];
  uiState.activeTopicSubTab = allowed.includes(tab) ? tab : 'theory';
  if (uiState.activeTopicSubTab === 'practice') {
    practicePage = 1;
  }
  appHooks.renderApp();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

export function resetTopicPractice(topicId) {
  const topic = getLoadedTopicObject(topicId);
  if (!topic || !Array.isArray(topic.practice)) return;

  topic.practice.forEach(q => {
    delete uiState.practiceAnswers[q.id];
  });
  practicePage = 1;

  showToast(t('reset_practice_toast'), 'info', 2200);
  appHooks.renderApp();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/*************************************************************************
 * 7. SMART NOTES RENDERERS (POINTS, SEARCHABLE TABLES, MEMORY HOOKS)
 *************************************************************************/
function renderTheoryPointsHtml(points) {
  if (!Array.isArray(points) || points.length === 0) return '';
  const bodyCls = theoryFontLarge ? 'text-sm sm:text-base' : 'text-xs sm:text-sm';
  return `
    <ul class="space-y-2 pt-1">
      ${points.map(pt => {
        const hasStructured = pt && typeof pt === 'object' && ('text' in pt || 'label' in pt);
        const label = hasStructured && pt.label ? pick(pt.label) : '';
        const text = hasStructured ? pick(pt.text) : pick(pt);
        const example = hasStructured && pt.example ? pick(pt.example) : '';
        return `
          <li class="bg-slate-50 dark:bg-midnight-950/70 border border-slate-200/80 dark:border-slate-700/60 rounded-xl px-3 py-2.5 flex items-start gap-2.5">
            <span class="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-gold-400 mt-2 shrink-0"></span>
            <div class="${bodyCls} text-slate-700 dark:text-slate-200 leading-relaxed min-w-0 space-y-1">
              <div>
                ${label ? `<strong class="text-slate-900 dark:text-white">${escapeHtml(label)}:</strong> ` : ''}
                <span>${escapeHtml(text)}</span>
              </div>
              ${example ? `
                <div class="inline-block text-[11px] font-mono font-semibold text-sky-800 dark:text-sky-300 bg-sky-100/80 dark:bg-sky-500/15 px-2 py-0.5 rounded-md">
                  ${escapeHtml(example)}
                </div>
              ` : ''}
            </div>
          </li>
        `;
      }).join('')}
    </ul>
  `;
}

function renderTheoryTableHtml(tableObj, tableIdx) {
  if (!tableObj || !Array.isArray(tableObj.headers) || !Array.isArray(tableObj.rows) || tableObj.rows.length === 0) {
    return '';
  }
  const showSearch = tableObj.searchable !== false && tableObj.rows.length >= 5;
  const cellCls = theoryFontLarge ? 'text-xs sm:text-sm' : 'text-[11px] sm:text-xs';

  return `
    <div class="space-y-2 pt-1">
      ${showSearch ? `
        <div class="flex items-center gap-2">
          <div class="relative flex-1">
            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">🔍</span>
            <input type="search" oninput="filterTheoryTable(${tableIdx}, this.value)"
              placeholder="${escapeHtml(lbl('වගුව තුළ සොයන්න...', 'Filter this table...', 'அட்டவணையில் தேடுக...'))}"
              class="w-full bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 focus:border-sky-400 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none" />
          </div>
          <span id="theory-table-count-${tableIdx}" class="text-[10px] font-extrabold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-midnight-950 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 rounded-xl shrink-0">
            ${tableObj.rows.length} / ${tableObj.rows.length}
          </span>
        </div>
      ` : ''}

      <div class="rounded-xl border border-slate-200 dark:border-slate-700/80 overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-100 dark:bg-midnight-950/90 border-b border-slate-200 dark:border-slate-700">
                ${tableObj.headers.map(h => `
                  <th class="px-3 py-2 text-[11px] font-extrabold text-amber-800 dark:text-amber-300 whitespace-nowrap">
                    ${escapeHtml(pick(h))}
                  </th>
                `).join('')}
              </tr>
            </thead>
            <tbody id="theory-table-body-${tableIdx}" class="divide-y divide-slate-200/80 dark:divide-slate-800">
              ${tableObj.rows.map((row, rIdx) => {
                const cells = Array.isArray(row) ? row : [];
                const searchBlob = cells.map(c => {
                  if (c && typeof c === 'object') {
                    return [c.si || '', c.en || '', c.ta || ''].join(' ');
                  }
                  return String(c || '');
                }).join(' ');
                return `
                  <tr data-search="${escapeHtml(searchBlob)}"
                    class="${rIdx % 2 === 0 ? 'bg-white dark:bg-slate-900/40' : 'bg-slate-50/70 dark:bg-midnight-950/50'} hover:bg-amber-50/50 dark:hover:bg-amber-500/10 transition">
                    ${cells.map((cell, cIdx) => `
                      <td class="px-3 py-2 ${cellCls} ${cIdx === 0 ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-200'} leading-snug align-top">
                        ${escapeHtml(pick(cell))}
                      </td>
                    `).join('')}
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderWorkedStepsHtml(steps) {
  const stepCls = theoryFontLarge ? 'text-sm' : 'text-xs';
  if (Array.isArray(steps) && steps.length > 0) {
    return `
      <ol class="space-y-1.5 pt-1">
        ${steps.map((st, idx) => `
          <li class="flex items-start gap-2 ${stepCls} text-emerald-950 dark:text-emerald-100 leading-relaxed">
            <span class="w-5 h-5 rounded-full bg-emerald-600/20 border border-emerald-500/40 text-emerald-800 dark:text-emerald-300 font-extrabold text-[10px] flex items-center justify-center shrink-0 mt-0.5">${idx + 1}</span>
            <span>${escapeHtml(pick(st))}</span>
          </li>
        `).join('')}
      </ol>
    `;
  }
  return `<p class="${stepCls} text-emerald-900 dark:text-emerald-100 leading-relaxed">${escapeHtml(pick(steps))}</p>`;
}

/*************************************************************************
 * 8. 3D ACTIVE RECALL FLASHCARDS ENGINE (ZERO SCROLL-JUMP IN-PLACE UPDATE)
 *************************************************************************/
function renderFlashcardsStageHtml() {
  const total = fcState.cards.length;
  if (total === 0) {
    return `
      <div class="surface-subtle rounded-2xl p-6 text-center text-xs text-slate-500 dark:text-slate-400">
        ${escapeHtml(lbl('මෙම පාඩමට තවම Flashcards එක් කර නැත.', 'No flashcards available for this lesson yet.', 'இந்தப் பாடத்திற்கு இன்னும் Flashcards இல்லை.'))}
      </div>
    `;
  }

  const masteredCount = fcState.mastered.length;
  const pct = Math.round((masteredCount / total) * 100);

  // All cards mastered celebration view
  if (fcState.queue.length === 0) {
    return `
      <div class="surface-card rounded-3xl p-6 text-center space-y-4 border-emerald-400/50">
        <div class="text-5xl">🎉</div>
        <div class="space-y-1">
          <h2 class="text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
            ${escapeHtml(lbl('විශිෂ්ටයි! සියලුම Flashcards මතකයි!', 'Awesome! All Flashcards Mastered!', 'அருமை! அனைத்து Flashcards-உம் நினைவில் உள்ளது!'))}
          </h2>
          <p class="text-xs text-slate-600 dark:text-slate-300">
            ${escapeHtml(lbl(
              `ඔබ කාඩ්පත් ${total}/${total} ම සාර්ථකව සම්පූර්ණ කළා. දැන් පෙරහුරු ප්‍රශ්න කරලා ඔබේ මතකය පරීක්ෂා කරමු!`,
              `You mastered all ${total}/${total} cards. Now test your memory with the Practice MCQs!`,
              `${total}/${total} அட்டைகளையும் முடித்துவிட்டீர்கள். இப்போது பயிற்சி வினாக்களைச் செய்யுங்கள்!`
            ))}
          </p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
          <button type="button" onclick="resetFlashcardsDeck()"
            class="py-3 rounded-xl surface-subtle hover:border-amber-400 text-xs font-extrabold text-slate-700 dark:text-slate-200 transition">
            🔄 ${escapeHtml(lbl('නැවත Flashcards පුහුණු වන්න', 'Review Deck Again', 'மீண்டும் பயிற்சி செய்'))}
          </button>
          <button type="button" onclick="setTopicSubTab('practice')"
            class="py-3 rounded-xl gold-gradient text-midnight-950 text-xs font-extrabold shadow-md hover:brightness-105 transition">
            🎯 ${escapeHtml(lbl('පෙරහුරු ප්‍රශ්න අරඹන්න →', 'Start Practice MCQs →', 'பயிற்சி வினாக்களைத் தொடங்கு →'))}
          </button>
        </div>
      </div>
    `;
  }

  const currentIdx = fcState.queue[0];
  const card = fcState.cards[currentIdx];
  const remaining = fcState.queue.length;
  const frontTextCls = theoryFontLarge ? 'text-lg sm:text-xl' : 'text-base sm:text-lg';
  const backTextCls = theoryFontLarge ? 'text-base sm:text-lg' : 'text-sm sm:text-base';

  return `
    <div class="space-y-4">
      <!-- Mastery Progress Bar & Controls -->
      <div class="surface-subtle rounded-2xl p-3.5 space-y-2">
        <div class="flex items-center justify-between gap-2 text-xs">
          <span class="font-extrabold text-emerald-700 dark:text-emerald-300">
            ✅ ${escapeHtml(lbl('මතක තබාගත්:', 'Mastered:', 'கற்றவை:'))} ${masteredCount} / ${total}
          </span>
          <div class="flex items-center gap-1.5">
            <span class="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              ${escapeHtml(lbl(`ඉතිරි: ${remaining}`, `Left: ${remaining}`, `மீதி: ${remaining}`))}
            </span>
            <button type="button" onclick="shuffleFlashcardsDeck()" title="Shuffle"
              class="px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-amber-400 transition">
              🔀
            </button>
            <button type="button" onclick="resetFlashcardsDeck()" title="Reset"
              class="px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-amber-400 transition">
              🔄
            </button>
          </div>
        </div>
        <div class="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
          <div class="h-full bg-gradient-to-r from-emerald-500 to-amber-400 rounded-full transition-all duration-300" style="width: ${pct}%"></div>
        </div>
      </div>

      <!-- 3D Flip Card Stage -->
      <div class="fc-scene" onclick="flipActiveFlashcard()">
        <div class="fc-card ${fcState.isFlipped ? 'is-flipped' : ''}">
          <!-- FRONT FACE (Prompt / Question) -->
          <div class="fc-face fc-front surface-card rounded-3xl p-6 flex flex-col justify-between min-h-[250px] border-2 border-amber-400/40 cursor-pointer">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-400/15 text-amber-800 dark:text-amber-300">
                ${card.tag ? escapeHtml(pick(card.tag)) : escapeHtml(lbl('ප්‍රශ්නය / කරුණ', 'PROMPT', 'வினா'))}
              </span>
              <span class="text-[11px] font-bold text-slate-400">#${currentIdx + 1}</span>
            </div>

            <div class="my-auto py-4 text-center">
              <p class="${frontTextCls} font-extrabold text-slate-900 dark:text-white leading-relaxed">
                ${escapeHtml(pick(card.front))}
              </p>
            </div>

            <div class="text-center">
              <span class="inline-flex items-center gap-1.5 text-[11px] font-bold text-sky-700 dark:text-sky-300 bg-sky-100/80 dark:bg-sky-500/15 px-3 py-1 rounded-full">
                👆 ${escapeHtml(lbl('පිළිතුර බැලීමට Tap කරන්න', 'Tap card to reveal answer', 'விடையைப் பார்க்க தட்டவும்'))}
              </span>
            </div>
          </div>

          <!-- BACK FACE (Answer + Optional Note) -->
          <div class="fc-face fc-back rounded-3xl p-6 flex flex-col justify-between min-h-[250px] bg-gradient-to-br from-emerald-50 via-white to-sky-50 dark:from-emerald-950/90 dark:via-midnight-900 dark:to-sky-950/90 border-2 border-emerald-500/70 shadow-xl cursor-pointer">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-800 dark:text-emerald-300">
                💡 ${escapeHtml(lbl('පිළිතුර', 'ANSWER', 'விடை'))}
              </span>
              <span class="text-[11px] font-bold text-slate-400">#${currentIdx + 1}</span>
            </div>

            <div class="my-auto py-3 text-center space-y-2.5">
              <p class="${backTextCls} font-extrabold text-emerald-950 dark:text-emerald-200 leading-relaxed">
                ${escapeHtml(pick(card.back))}
              </p>
              ${card.note ? `
                <p class="text-xs text-slate-600 dark:text-slate-300 bg-white/70 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700/70 rounded-xl px-3 py-2 leading-relaxed">
                  ${escapeHtml(pick(card.note))}
                </p>
              ` : ''}
            </div>

            <div class="text-center text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              ${escapeHtml(lbl('පහළින් ඔබේ මතක මට්ටම තෝරන්න ↓', 'Rate your recall below ↓', 'கீழே உங்கள் நினைவு நிலையைத் தேர்ந்தெடு ↓'))}
            </div>
          </div>
        </div>
      </div>

      <!-- Recall Rating Action Buttons -->
      ${fcState.isFlipped ? `
        <div class="grid grid-cols-2 gap-3 animate-fade-up">
          <button type="button" onclick="rateActiveFlashcard('again')"
            class="py-3.5 px-3 rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 border-2 border-amber-400/60 text-amber-900 dark:text-amber-300 text-xs sm:text-sm font-extrabold transition active:scale-[0.98]">
            🔁 ${escapeHtml(lbl('නැවත බලන්න', 'Review Again', 'மீண்டும் பார்க்க'))}
          </button>
          <button type="button" onclick="rateActiveFlashcard('gotit')"
            class="py-3.5 px-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-extrabold shadow-md transition active:scale-[0.98]">
            ✅ ${escapeHtml(lbl('මතකයි!', 'Got It!', 'நினைவில் உள்ளது!'))}
          </button>
        </div>
      ` : `
        <button type="button" onclick="flipActiveFlashcard()"
          class="w-full py-3.5 rounded-2xl gold-gradient text-midnight-950 font-extrabold text-sm shadow-md hover:brightness-105 active:scale-[0.98] transition">
          👁️ ${escapeHtml(lbl('පිළිතුර පෙන්වන්න', 'Show Answer', 'விடையைக் காட்டு'))}
        </button>
      `}
    </div>
  `;
}

function updateFlashcardsStageInPlace() {
  const stage = document.getElementById('fc-stage-wrap');
  if (stage) {
    stage.innerHTML = renderFlashcardsStageHtml();
  } else {
    appHooks.renderApp();
  }
}

export function flipActiveFlashcard() {
  if (fcState.queue.length === 0) return;
  fcState.isFlipped = !fcState.isFlipped;
  updateFlashcardsStageInPlace();
}

export async function rateActiveFlashcard(verdict) {
  if (fcState.queue.length === 0) return;
  const currentIdx = fcState.queue.shift();
  fcState.isFlipped = false;

  if (verdict === 'gotit') {
    if (!fcState.mastered.includes(currentIdx)) {
      fcState.mastered.push(currentIdx);
    }
    if (fcState.queue.length === 0 && !fcState.rewardClaimed) {
      fcState.rewardClaimed = true;
      const nextXp = appState.user.xp + 20;
      showToast(lbl('🎉 සියලුම Flashcards සම්පූර්ණයි! +20 XP', '🎉 Deck Mastered! +20 XP', '🎉 அனைத்தும் நிறைவு! +20 XP'), 'gold', 3200);
      const res = await syncProfileSafeUpdate({ xp_points: nextXp });
      if (res.ok) {
        appState.user.xp = nextXp;
        appHooks.updateHeaderUI();
      }
    }
  } else {
    // Spaced re-insertion: place 2–3 cards later (or end of queue) for optimal active recall
    const insertAt = Math.min(fcState.queue.length, 2);
    fcState.queue.splice(insertAt, 0, currentIdx);
  }

  updateFlashcardsStageInPlace();
}

export function shuffleFlashcardsDeck() {
  if (fcState.queue.length <= 1) return;
  for (let i = fcState.queue.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [fcState.queue[i], fcState.queue[j]] = [fcState.queue[j], fcState.queue[i]];
  }
  fcState.isFlipped = false;
  showToast(lbl('🔀 කාඩ්පත් මිශ්‍ර කරන ලදී', '🔀 Deck shuffled', '🔀 அட்டைகள் கலக்கப்பட்டன'), 'info', 1600);
  updateFlashcardsStageInPlace();
}

export function resetFlashcardsDeck() {
  const topic = getLoadedTopicObject(uiState.activeTopicId);
  if (!topic) return;
  initFlashcardsForTopic(topic, true);
  updateFlashcardsStageInPlace();
}

window.flipActiveFlashcard = flipActiveFlashcard;
window.rateActiveFlashcard = rateActiveFlashcard;
window.shuffleFlashcardsDeck = shuffleFlashcardsDeck;
window.resetFlashcardsDeck = resetFlashcardsDeck;

/*************************************************************************
 * 9. PRACTICE CARD RENDERER & TOPIC DETAIL VIEW (2-TAB OR 3-TAB AUTO)
 *************************************************************************/
function renderSinglePracticeCard(q, globalNum) {
  const chosen = uiState.practiceAnswers[q.id];
  const answered = chosen !== undefined;
  const qTextCls = theoryFontLarge ? 'text-base' : 'text-sm';
  const optCls = theoryFontLarge ? 'text-sm sm:text-base' : 'text-xs sm:text-sm';

  return `
    <article id="tp-card-${escapeHtml(q.id)}" class="surface-card rounded-2xl p-4">
      <div class="flex items-center justify-between gap-2 mb-1.5">
        <div class="flex items-center gap-2 min-w-0">
          <span class="text-[11px] font-extrabold text-amber-700 dark:text-gold-400 shrink-0">#${globalNum}</span>
          ${q.topic ? `<span class="text-[10px] font-bold text-slate-500 dark:text-slate-400 truncate">${escapeHtml(pick(q.topic))}</span>` : ''}
        </div>
        <button onclick="reportQuestionIssue('${escapeHtml(q.id)}')" class="no-print text-[10px] font-semibold text-slate-400 hover:text-red-500 transition shrink-0">
          ${escapeHtml(t('report_q_btn'))}
        </button>
      </div>
      <h2 class="${qTextCls} font-bold text-slate-900 dark:text-white leading-relaxed mb-3">${escapeHtml(pick(q.q))}</h2>
      ${q.diagram_svg ? `
        <div class="mb-3 flex justify-center bg-slate-50 dark:bg-midnight-950/80 border border-slate-200 dark:border-slate-700/70 rounded-xl p-2.5 overflow-x-auto">
          ${q.diagram_svg}
        </div>
      ` : ''}
      <div class="space-y-2">
        ${q.options.map((opt, oIdx) => {
          let cls = 'bg-slate-50 dark:bg-midnight-950 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-amber-500';
          if (answered) {
            if (oIdx === q.correct) cls = 'bg-emerald-50 dark:bg-emerald-950/80 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-bold';
            else if (oIdx === chosen) cls = 'bg-red-50 dark:bg-red-950/80 border-red-500 text-red-900 dark:text-red-200';
            else cls = 'bg-slate-50/50 dark:bg-midnight-950/40 border-slate-200 dark:border-slate-800 text-slate-400';
          }
          return `
            <button type="button" ${answered ? 'disabled' : ''} onclick="handlePracticeAnswer('${escapeHtml(q.id)}', ${oIdx})"
              class="w-full text-left border rounded-xl px-3.5 py-2.5 ${optCls} transition flex items-center justify-between ${cls}">
              <span><strong class="mr-2">${['A', 'B', 'C', 'D'][oIdx]}.</strong> ${escapeHtml(pick(opt))}</span>
              ${answered && oIdx === q.correct ? '<span>✅</span>' : (answered && oIdx === chosen ? '<span>❌</span>' : '')}
            </button>
          `;
        }).join('')}
      </div>
      ${answered ? `
        <div class="mt-3 p-3 rounded-xl bg-sky-50 dark:bg-midnight-950/80 border border-sky-300 dark:border-sky-500/30 text-xs text-slate-800 dark:text-sky-100 leading-relaxed">
          <strong class="text-amber-700 dark:text-gold-400">${escapeHtml(t('shortcut_label'))}</strong> ${escapeHtml(pick(q.explanation))}
        </div>
      ` : ''}
    </article>
  `;
}

export function renderTopicDetail() {
  if (uiState.topicDetailLoading) {
    return renderSkeletonView(t('loading_data'));
  }

  const topic = getLoadedTopicObject(uiState.activeTopicId);
  if (!topic) return renderTheoryArena();

  initFlashcardsForTopic(topic, false);

  const rawTheory = Array.isArray(topic.theory) ? topic.theory : [];
  const theoryItems = rawTheory.filter(item => item && item.type !== 'flashcards');
  const hasFlashcards = fcState.cards.length > 0;
  const practiceItems = Array.isArray(topic.practice) ? topic.practice : [];
  const worked = topic.workedExample || {};

  if (uiState.activeTopicSubTab === 'flashcards' && !hasFlashcards) {
    uiState.activeTopicSubTab = 'theory';
  }

  const totalQ = practiceItems.length;
  const answeredInTopic = practiceItems.filter(q => uiState.practiceAnswers[q.id] !== undefined).length;
  const totalPages = Math.max(1, Math.ceil(totalQ / PRACTICE_PER_PAGE));
  if (practicePage > totalPages) practicePage = totalPages;
  const startIdx = (practicePage - 1) * PRACTICE_PER_PAGE;
  const pageQuestions = practiceItems.slice(startIdx, startIdx + PRACTICE_PER_PAGE);

  const locTitle = pick(topic.title);
  const locSub = pick(topic.subtitle);
  const locUpdated = pick(topic.updated);
  const bodyCls = theoryFontLarge ? 'text-sm sm:text-base' : 'text-xs sm:text-sm';

  let tableCounter = 0;

  return `
    <div class="print-blocked-notice">
      🔒 IQ Guru Study Notes &amp; Practice Questions are protected and cannot be printed.
    </div>

    <div class="protected-study-content p-4 sm:p-5 pb-32 space-y-4 animate-fade-up"
      oncopy="return false" oncut="return false" oncontextmenu="return false">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5 min-w-0">
          <button onclick="closeTopicDetail()" aria-label="Back"
            class="w-9 h-9 rounded-xl surface-subtle flex items-center justify-center text-slate-800 dark:text-white font-bold no-print shrink-0">←</button>
          <div class="min-w-0">
            <h1 class="text-lg font-extrabold text-slate-900 dark:text-white leading-snug">${topic.icon || '📘'} ${escapeHtml(locTitle)}</h1>
            <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${escapeHtml(locSub)} • ${escapeHtml(locUpdated)}</p>
          </div>
        </div>
        <button onclick="toggleTheoryFont()" title="Text Size"
          class="no-print px-2.5 py-1.5 rounded-xl surface-subtle text-xs font-extrabold text-slate-700 dark:text-slate-200 shrink-0">
          ${theoryFontLarge ? 'A-' : 'A+'}
        </button>
      </div>

      <!-- Adaptive 2-Tab (IQ) or 3-Stage Learning Loop Tabs (GK / Notes + 3D Flashcards + Practice) -->
      <div class="grid ${hasFlashcards ? 'grid-cols-3' : 'grid-cols-2'} gap-1.5 bg-slate-200 dark:bg-midnight-950 p-1 rounded-2xl no-print">
        <button onclick="setTopicSubTab('theory')" class="py-2 px-1 rounded-xl text-[11px] sm:text-xs font-extrabold transition ${uiState.activeTopicSubTab === 'theory' ? 'gold-gradient text-midnight-950 shadow-sm' : 'text-slate-600 dark:text-slate-400'}">
          📖 ${escapeHtml(lbl('සටහන්', 'Notes', 'குறிப்புகள்'))}
        </button>
        ${hasFlashcards ? `
          <button onclick="setTopicSubTab('flashcards')" class="py-2 px-1 rounded-xl text-[11px] sm:text-xs font-extrabold transition ${uiState.activeTopicSubTab === 'flashcards' ? 'gold-gradient text-midnight-950 shadow-sm' : 'text-slate-600 dark:text-slate-400'}">
            🃏 ${escapeHtml(lbl('Flashcards', 'Flashcards', 'Flashcards'))} (${fcState.cards.length})
          </button>
        ` : ''}
        <button onclick="setTopicSubTab('practice')" class="py-2 px-1 rounded-xl text-[11px] sm:text-xs font-extrabold transition ${uiState.activeTopicSubTab === 'practice' ? 'gold-gradient text-midnight-950 shadow-sm' : 'text-slate-600 dark:text-slate-400'}">
          🎯 ${escapeHtml(lbl('පෙරහුරු', 'Practice', 'பயிற்சி'))} (${totalQ})
        </button>
      </div>

      ${uiState.activeTopicSubTab === 'theory' ? `
        <div class="space-y-3.5">
          ${theoryItems.map(item => {
            const tableHtml = item.table ? renderTheoryTableHtml(item.table, ++tableCounter) : '';
            return `
              <article class="surface-card rounded-2xl p-4 space-y-2.5">
                <h2 class="text-sm font-extrabold text-amber-700 dark:text-gold-400">${escapeHtml(pick(item.title))}</h2>
                ${item.desc ? `<p class="${bodyCls} text-slate-700 dark:text-slate-200 leading-relaxed">${escapeHtml(pick(item.desc))}</p>` : ''}
                ${renderTheoryPointsHtml(item.points)}
                ${tableHtml}
                ${item.formula ? `
                  <div class="bg-amber-50 dark:bg-midnight-950 border border-amber-300/70 dark:border-gold-400/30 rounded-xl px-3 py-2 text-xs font-mono font-bold text-amber-900 dark:text-gold-300 overflow-x-auto">
                    ${escapeHtml(pick(item.formula))}
                  </div>
                ` : ''}
                ${item.memory_hook ? `
                  <div class="bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-300/70 dark:border-indigo-400/35 rounded-xl px-3 py-2.5 text-xs text-indigo-950 dark:text-indigo-200 leading-relaxed">
                    <strong class="text-indigo-700 dark:text-indigo-300">🧠 ${escapeHtml(lbl('මතක උපක්‍රමය:', 'Memory Hook:', 'நினைவு உத்தி:'))}</strong>
                    <span> ${escapeHtml(pick(item.memory_hook))}</span>
                  </div>
                ` : ''}
                ${item.tip ? `
                  <div class="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300/60 dark:border-emerald-500/30 rounded-xl px-3 py-2 text-[11px] font-semibold text-emerald-900 dark:text-emerald-200 leading-relaxed">
                    ⚡ ${escapeHtml(pick(item.tip))}
                  </div>
                ` : ''}
                ${item.diagram_svg ? `
                  <div class="flex justify-center bg-slate-50 dark:bg-midnight-950/80 border border-slate-200 dark:border-slate-700/70 rounded-xl p-3 overflow-x-auto">
                    ${item.diagram_svg}
                  </div>
                ` : ''}
              </article>
            `;
          }).join('')}

          ${worked.q ? `
            <div class="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-500/40 rounded-2xl p-4 space-y-2">
              <h2 class="text-xs font-extrabold text-emerald-800 dark:text-emerald-300">${escapeHtml(t('worked_example'))}</h2>
              <p class="text-sm font-bold text-slate-900 dark:text-white">${escapeHtml(pick(worked.q))}</p>
              ${renderWorkedStepsHtml(worked.steps)}
              ${worked.diagram_svg ? `
                <div class="pt-2 flex justify-center overflow-x-auto">
                  ${worked.diagram_svg}
                </div>
              ` : ''}
            </div>
          ` : ''}

          <!-- Smart Next-Stage CTA -->
          <div class="no-print grid ${hasFlashcards ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'} gap-2.5">
            ${hasFlashcards ? `
              <button onclick="setTopicSubTab('flashcards')"
                class="w-full py-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/50 text-sky-900 dark:text-sky-200 font-extrabold text-sm transition">
                🃏 ${escapeHtml(lbl(`3D Flashcards මතක තබාගන්න (${fcState.cards.length})`, `Memorize with 3D Flashcards (${fcState.cards.length})`, `3D Flashcards (${fcState.cards.length})`))}
              </button>
            ` : ''}
            <button onclick="setTopicSubTab('practice')"
              class="w-full gold-gradient text-midnight-950 font-extrabold text-sm py-3 rounded-xl shadow-md hover:brightness-105 transition">
              ${escapeHtml(t('start_practice_btn'))} (${totalQ})
            </button>
          </div>
        </div>
      ` : uiState.activeTopicSubTab === 'flashcards' ? `
        <div id="fc-stage-wrap">
          ${renderFlashcardsStageHtml()}
        </div>
      ` : `
        <div class="space-y-3.5">
          <!-- Progress & Reset Bar -->
          <div class="no-print flex items-center justify-between gap-2 surface-subtle rounded-2xl px-3.5 py-2.5">
            <span class="text-xs font-bold text-slate-600 dark:text-slate-300">
              ${escapeHtml(t('answered_label'))}: <strong id="tp-answered-count" class="text-amber-700 dark:text-gold-400">${answeredInTopic}/${totalQ}</strong>
            </span>
            <button onclick="resetTopicPractice('${escapeHtml(topic.id)}')"
              class="inline-flex items-center gap-1.5 bg-amber-100 hover:bg-amber-200 dark:bg-gold-400/15 dark:hover:bg-gold-400/25 border border-amber-300 dark:border-gold-400/40 text-amber-900 dark:text-gold-300 text-xs font-extrabold px-3 py-1.5 rounded-xl transition">
              ${escapeHtml(t('reset_practice_btn'))}
            </button>
          </div>

          <!-- 10-by-10 Question Set Tabs -->
          ${totalPages > 1 ? `
            <div class="flex flex-wrap gap-1.5 pb-0.5">
              ${Array.from({ length: totalPages }, (_, i) => {
                const pNum = i + 1;
                const from = i * PRACTICE_PER_PAGE + 1;
                const to = Math.min(totalQ, (i + 1) * PRACTICE_PER_PAGE);
                const slice = practiceItems.slice(from - 1, to);
                const doneCnt = slice.filter(q => uiState.practiceAnswers[q.id] !== undefined).length;
                const isComplete = doneCnt === slice.length && slice.length > 0;
                const isActive = practicePage === pNum;
                return `
                  <button onclick="setPracticePage(${pNum})"
                    class="px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${isActive
                      ? 'gold-gradient text-midnight-950 border-gold-400 shadow-sm'
                      : 'surface-subtle text-slate-600 dark:text-slate-300 hover:border-amber-400'}">
                    Q ${from}–${to} ${isComplete ? '✓' : (doneCnt > 0 ? `(${doneCnt})` : '')}
                  </button>
                `;
              }).join('')}
            </div>
          ` : ''}

          ${pageQuestions.map((q, localIdx) => renderSinglePracticeCard(q, startIdx + localIdx + 1)).join('')}

          ${totalPages > 1 ? `
            <div class="flex items-center justify-between gap-2 pt-1">
              <button ${practicePage <= 1 ? 'disabled' : ''} onclick="setPracticePage(${practicePage - 1})"
                class="flex-1 py-2.5 rounded-xl surface-subtle text-xs font-extrabold text-slate-800 dark:text-white disabled:opacity-40">
                ${escapeHtml(t('prev_page'))}
              </button>
              <span class="text-xs font-bold text-slate-500 dark:text-slate-400 px-2">${practicePage} / ${totalPages}</span>
              <button ${practicePage >= totalPages ? 'disabled' : ''} onclick="setPracticePage(${practicePage + 1})"
                class="flex-1 py-2.5 rounded-xl gold-gradient text-midnight-950 text-xs font-extrabold shadow disabled:opacity-40">
                ${escapeHtml(t('next_page'))}
              </button>
            </div>
          ` : ''}
        </div>
      `}
    </div>
  `;
}

export async function handlePracticeAnswer(qId, selectedIdx) {
  if (uiState.practiceAnswers[qId] !== undefined) return; // Prevent double-click XP exploits

  const topic = getLoadedTopicObject(uiState.activeTopicId);
  if (!topic || !Array.isArray(topic.practice)) return;
  const qIdx = topic.practice.findIndex(item => item.id === qId);
  if (qIdx === -1) return;
  const q = topic.practice[qIdx];

  // Instant UI state update (0ms lag, zero scroll jump)
  uiState.practiceAnswers[qId] = selectedIdx;
  incrementDailyGoal(1);

  const cardEl = document.getElementById(`tp-card-${qId}`);
  if (cardEl) {
    cardEl.outerHTML = renderSinglePracticeCard(q, qIdx + 1);
    const totalQ = topic.practice.length;
    const answeredInTopic = topic.practice.filter(item => uiState.practiceAnswers[item.id] !== undefined).length;
    const countEl = document.getElementById('tp-answered-count');
    if (countEl) countEl.textContent = `${answeredInTopic}/${totalQ}`;
  } else {
    const prevY = window.scrollY;
    appHooks.renderApp();
    window.scrollTo(0, prevY);
  }

  // Sync XP / Mistakes in background
  if (selectedIdx === q.correct) {
    const nextXp = appState.user.xp + 15;
    showToast(t('correct_xp_toast'), 'success', 2000);
    const res = await syncProfileSafeUpdate({ xp_points: nextXp });
    if (res.ok) {
      appState.user.xp = nextXp;
      appHooks.updateHeaderUI();
    }
  } else {
    addMistake(q);
    showToast(t('wrong_mistake_toast'), 'error', 2400);
  }
}

export function promptProUpgrade(itemName) {
  openModal(`
    <div class="p-6 text-center space-y-3">
      <div class="text-4xl">👑</div>
      <h3 class="text-base font-extrabold text-slate-900 dark:text-white">"${escapeHtml(itemName)}" — PRO</h3>
      <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
        ${escapeHtml(t('pro_upgrade_prompt_desc'))}
      </p>
      <div class="flex gap-2.5 pt-2">
        <button onclick="closeModal()" class="flex-1 surface-subtle text-slate-700 dark:text-slate-300 text-xs font-bold py-3 rounded-xl">
          ${escapeHtml(t('cancel'))}
        </button>
        <button onclick="closeModal(); navigateTo('pro');" class="flex-1 gold-gradient text-midnight-950 text-xs font-extrabold py-3 rounded-xl shadow">
          ${escapeHtml(t('nav_pro'))} →
        </button>
      </div>
    </div>
  `);
}
