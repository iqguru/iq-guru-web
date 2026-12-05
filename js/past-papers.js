/*************************************************************************
 * IQ Guru (IQ ගුරු) — Unified Full-Screen Exam Hall (Model Papers & Past Papers)
 * Features:
 *  - Full-screen lobby & paper runner (replaces cramped floating modal)
 *  - Clean 2-tab separation: Model Papers vs Official Past Papers
 *  - Wrapped Exam Category & Subject chips (all 5 subjects always visible)
 *  - Study Mode & Real Exam Mode (no topic spoilers in Exam Mode)
 *  - Zero scroll-jump in-place DOM updates + Sticky Exam Bar + A-/A+ Font toggle
 * File: js/past-papers.js
 *************************************************************************/

import { sb, escapeHtml } from './security-supabase.js';
import { getLang, t, pick } from './i18n.js';
import {
  appState,
  appHooks,
  fetchPastPapersCatalog,
  fetchPastPaperDetail,
  incrementDailyGoal,
  addMistake,
  showToast,
  renderAppFooter
} from './state-utils.js';
import { promptProUpgrade } from './dashboard-theory.js';

let activePaperType = 'model_paper'; // 'model_paper' | 'past_paper'
let activeExamCategory = 'ALL';
let activeSubject = 'ALL';           // 'ALL' | 'iq' | 'gk' | 'language' | 'special'
let activePaper = null;
let activeMode = 'study';            // 'study' | 'exam'
let paperAnswers = {};
let paperTimerId = null;
let paperRemainingSec = 0;
let paperStartTs = 0;
let paperSubmitted = false;
let readerFontLarge = false;
let isLoadingPaper = false;

const EXAM_CATS = [
  { id: 'ALL', si: 'සියල්ල', en: 'All Exams', ta: 'அனைத்தும்' },
  { id: 'MSO', si: 'MSO', en: 'MSO', ta: 'MSO' },
  { id: 'EXCISE', si: 'සුරාබදු', en: 'Excise', ta: 'மதுவரி' },
  { id: 'LIBRARIAN', si: 'පුස්තකාල', en: 'Librarian', ta: 'நூலகர்' },
  { id: 'SLAS', si: 'SLAS / Common', en: 'SLAS / Common', ta: 'SLAS / Common' },
  { id: 'IRD', si: 'IRD', en: 'IRD', ta: 'IRD' },
  { id: 'BANK', si: 'බැංකු', en: 'Banking', ta: 'வங்கி' },
  { id: 'LAW', si: 'නීති ප්‍රවේශ', en: 'Law', ta: 'சட்டம்' },
  { id: 'SLFS', si: 'SLFS', en: 'SLFS', ta: 'SLFS' },
  { id: 'GOV_PAST', si: 'වෙනත් රජයේ', en: 'Other Gov', ta: 'பிற அரசு' }
];

const SUBJECT_DEFS = [
  {
    id: 'ALL', icon: '📚',
    si: 'සියල්ල', en: 'All Subjects', ta: 'அனைத்தும்',
    badgeCls: ''
  },
  {
    id: 'iq', icon: '🧠',
    si: 'IQ', en: 'IQ', ta: 'நுண்ணறிவு',
    fullSi: 'බුද්ධි පරීක්ෂණය', fullEn: 'IQ / Aptitude', fullTa: 'நுண்ணறிவு',
    badgeCls: 'bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300 border border-sky-300/60 dark:border-sky-400/30'
  },
  {
    id: 'gk', icon: '🌍',
    si: 'සාමාන්‍ය දැනීම', en: 'GK', ta: 'பொது அறிவு',
    fullSi: 'සාමාන්‍ය දැනීම', fullEn: 'General Knowledge', fullTa: 'பொது அறிவு',
    badgeCls: 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-300/60 dark:border-emerald-400/30'
  },
  {
    id: 'language', icon: '✍️',
    si: 'භාෂාව', en: 'Language', ta: 'மொழி',
    fullSi: 'භාෂාව සහ අවබෝධය', fullEn: 'Language & Comp.', fullTa: 'மொழி & கிரகித்தல்',
    badgeCls: 'bg-fuchsia-100 dark:bg-fuchsia-500/20 text-fuchsia-800 dark:text-fuchsia-300 border border-fuchsia-300/60 dark:border-fuchsia-400/30'
  },
  {
    id: 'special', icon: '⚖️',
    si: 'විෂය විශේෂ', en: 'Special', ta: 'சிறப்பு',
    fullSi: 'විෂය විශේෂ', fullEn: 'Subject Special', fullTa: 'சிறப்புப் பாடம்',
    badgeCls: 'bg-orange-100 dark:bg-orange-500/20 text-orange-800 dark:text-orange-300 border border-orange-300/60 dark:border-orange-400/30'
  }
];

function lbl(si, en, ta) {
  const l = getLang();
  return l === 'en' ? en : (l === 'ta' ? ta : si);
}

function getSubjectMeta(subId) {
  return SUBJECT_DEFS.find(s => s.id === subId) || SUBJECT_DEFS[1];
}

function clearPaperTimer() {
  if (paperTimerId) {
    clearInterval(paperTimerId);
    paperTimerId = null;
  }
}

function formatMMSS(sec) {
  const safe = Math.max(0, sec);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/*************************************************************************
 * 1. NAVIGATION HELPERS (Redirects Home Tiles & Tabs into Full-Screen Exam Hall)
 *************************************************************************/
export function openExamHall(paperType = 'model_paper', category = 'ALL', subject = 'ALL') {
  clearPaperTimer();
  activePaper = null;
  paperSubmitted = false;
  isLoadingPaper = false;
  activePaperType = paperType === 'past_paper' ? 'past_paper' : 'model_paper';
  activeExamCategory = category || 'ALL';
  activeSubject = subject || 'ALL';

  if (typeof window.closeModal === 'function') window.closeModal();
  if (typeof window.navigateTo === 'function') {
    window.navigateTo('exams');
  }
  appHooks.renderApp();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

export function openPastPapersHub(initialCategory = 'ALL') {
  openExamHall('past_paper', initialCategory, 'ALL');
}

export function openModelPapersHub(initialCategory = 'ALL') {
  openExamHall('model_paper', initialCategory, 'ALL');
}

export function switchHubPaperType(type) {
  activePaperType = type === 'past_paper' ? 'past_paper' : 'model_paper';
  activeExamCategory = 'ALL';
  activeSubject = 'ALL';
  appHooks.renderApp();
}

export function setPastPaperCategory(cat) {
  activeExamCategory = cat || 'ALL';
  activeSubject = 'ALL';
  appHooks.renderApp();
}

export function setPastPaperSubject(sub) {
  activeSubject = sub || 'ALL';
  appHooks.renderApp();
}

export function exitActivePaperToHall() {
  clearPaperTimer();
  activePaper = null;
  paperSubmitted = false;
  isLoadingPaper = false;
  appHooks.renderApp();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/*************************************************************************
 * 2. MAIN FULL-SCREEN ENTRY POINT (Called by app.js for the 'exams' Tab)
 *************************************************************************/
export function renderExamHallPage() {
  if (!appState.pastPapersCatalogAttempted && appState.session) {
    fetchPastPapersCatalog().then(() => {
      appHooks.renderApp();
    });
  }

  if (isLoadingPaper) {
    return `
      <div class="p-8 text-center space-y-3 animate-fade-up">
        <div class="text-4xl animate-pulse">⏱️</div>
        <p class="text-sm font-bold text-slate-500 dark:text-slate-300">
          ${escapeHtml(lbl('ප්‍රශ්න පත්‍රය සූදානම් වෙමින් පවතී...', 'Preparing your exam paper...', 'வினாத்தாள் தயாராகிறது...'))}
        </p>
      </div>
    `;
  }

  if (activePaper) {
    return renderFullScreenActivePaper();
  }

  return renderFullScreenExamLobby();
}

/*************************************************************************
 * 3. FULL-SCREEN EXAM HALL LOBBY (Model Papers + Past Papers Unified)
 *************************************************************************/
function renderFullScreenExamLobby() {
  const isPro = appState.user.plan === 'pro';
  const allList = appState.pastPapersCatalog || [];
  const modelCount = allList.filter(p => p.paperType === 'model_paper' && p.questionCount > 0).length;
  const pastCount = allList.filter(p => p.paperType === 'past_paper' && p.questionCount > 0).length;

  const typeList = allList.filter(p => p.paperType === activePaperType && p.questionCount > 0);
  const examFiltered = activeExamCategory === 'ALL'
    ? typeList
    : typeList.filter(p => p.examCategory === activeExamCategory);

  const filtered = activeSubject === 'ALL'
    ? examFiltered
    : examFiltered.filter(p => (p.subject || 'iq') === activeSubject);

  // Show categories with papers (+ ALL)
  const availableCats = EXAM_CATS.filter(c =>
    c.id === 'ALL' || typeList.some(p => p.examCategory === c.id)
  );

  const isModel = activePaperType === 'model_paper';

  return `
    <div class="p-4 sm:p-5 pb-28 space-y-4 animate-fade-up">
      <!-- Page Header -->
      <div>
        <h1 class="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <span>⏱️</span>
          <span>${escapeHtml(lbl('විභාග ශාලාව', 'Exam Hall', 'தேர்வு மண்டபம்'))}</span>
        </h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          ${escapeHtml(lbl(
            'ආදර්ශ පත්‍ර සහ පසුගිය විභාග පත්‍ර — Study Mode හෝ Real Exam Mode තෝරා පුහුණු වන්න.',
            'Model Papers & Official Past Papers — Practice in Study Mode or Timed Exam Mode.',
            'மாதிரி & கடந்தகால வினாத்தாள்கள் — பயிற்சி அல்லது நேரத் தேர்வு முறையில் பயிலுங்கள்.'
          ))}
        </p>
      </div>

      <!-- 1. Main Switcher: Model Papers vs Official Past Papers -->
      <div class="grid grid-cols-2 gap-1.5 bg-slate-200/90 dark:bg-midnight-950 p-1.5 rounded-2xl border border-slate-300/70 dark:border-slate-800">
        <button onclick="switchHubPaperType('model_paper')"
          class="py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition flex items-center justify-center gap-1.5 ${isModel
            ? 'gold-gradient text-midnight-950 shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}">
          <span>📝</span>
          <span>${escapeHtml(lbl('ආදර්ශ පත්‍ර', 'Model Papers', 'மாதிரித் தாள்'))}</span>
          <span class="text-[11px] opacity-85">(${modelCount})</span>
        </button>
        <button onclick="switchHubPaperType('past_paper')"
          class="py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition flex items-center justify-center gap-1.5 ${!isModel
            ? 'bg-indigo-600 text-white shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}">
          <span>📜</span>
          <span>${escapeHtml(lbl('පසුගිය පත්‍ර', 'Past Papers', 'கடந்தகாலம்'))}</span>
          <span class="text-[11px] opacity-85">(${pastCount})</span>
        </button>
      </div>

      <!-- 2. Filter Panel (Wrapped Chips — NEVER clipped horizontally!) -->
      <div class="surface-card rounded-2xl p-3.5 space-y-3">
        <!-- Exam Filter -->
        <div class="space-y-1.5">
          <div class="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            🎯 ${escapeHtml(lbl('තරග විභාගය තෝරන්න', 'Select Exam', 'தேர்வைத் தேர்ந்தெடுக்கவும்'))}
          </div>
          <div class="flex flex-wrap gap-1.5">
            ${availableCats.map(c => {
              const isSel = activeExamCategory === c.id;
              return `
                <button onclick="setPastPaperCategory('${c.id}')"
                  class="px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${isSel
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                    : 'surface-subtle text-slate-600 dark:text-slate-300 hover:border-amber-400'}">
                  ${escapeHtml(lbl(c.si, c.en, c.ta))}
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Subject Filter (All 5 Always Visible in Clean Wrapped Layout) -->
        <div class="space-y-1.5 pt-2.5 border-t border-slate-200/80 dark:border-slate-700/60">
          <div class="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            📂 ${escapeHtml(lbl('විෂය කාණ්ඩය', 'Subject Filter', 'பாடப் பிரிவு'))}
          </div>
          <div class="flex flex-wrap gap-1.5">
            ${SUBJECT_DEFS.map(s => {
              const cnt = s.id === 'ALL'
                ? examFiltered.length
                : examFiltered.filter(p => (p.subject || 'iq') === s.id).length;
              const isSel = activeSubject === s.id;
              const isEmpty = cnt === 0 && s.id !== 'ALL';
              return `
                <button onclick="setPastPaperSubject('${s.id}')"
                  class="px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border transition ${isSel
                    ? 'bg-sky-500 text-slate-950 border-sky-400 shadow-sm'
                    : isEmpty
                      ? 'bg-slate-100/50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 hover:border-slate-400'
                      : 'surface-subtle text-slate-700 dark:text-slate-200 hover:border-sky-400'}">
                  ${s.icon} ${escapeHtml(lbl(s.si, s.en, s.ta))} <span class="opacity-80">(${cnt})</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>

      <!-- 3. Papers Grid (2 Columns on Desktop, 1 on Mobile) -->
      ${filtered.length === 0 ? `
        <div class="surface-subtle rounded-2xl p-8 text-center space-y-2 border border-dashed border-slate-300 dark:border-slate-700">
          <div class="text-3xl">${isModel ? '📝' : '📜'}</div>
          <p class="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300">
            ${escapeHtml(lbl(
              'මෙම විෂය / විභාග කාණ්ඩය සඳහා ප්‍රශ්න පත්‍ර ළඟදීම එක් කෙරේ.',
              'Papers for this exam/subject are being added soon.',
              'இந்தப் பிரிவிற்கான வினாத்தாள்கள் விரைவில் இணைக்கப்படும்.'
            ))}
          </p>
          ${activeSubject !== 'ALL' || activeExamCategory !== 'ALL' ? `
            <button onclick="setPastPaperCategory('ALL')"
              class="mt-1 px-4 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-800 dark:text-amber-300 text-xs font-extrabold">
              ${escapeHtml(lbl('සියලුම පත්‍ර පෙන්වන්න', 'Show All Papers', 'அனைத்தையும் காட்டு'))}
            </button>
          ` : ''}
        </div>
      ` : `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          ${filtered.map(p => {
            const locked = p.isPro && !isPro;
            const locTitle = pick(p.title);
            const safeTitle = escapeHtml(locTitle).replace(/'/g, "\\'");
            const subMeta = getSubjectMeta(p.subject || 'iq');

            return `
              <article class="surface-card rounded-2xl p-4 flex flex-col h-full hover:border-amber-400/60 transition">
                <div class="space-y-2">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-[10px] font-extrabold bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2 py-0.5 rounded-md">${escapeHtml(p.paperType === 'past_paper' ? `${p.examCategory} ${p.examYear}` : p.examCategory)}</span>
                    <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-md ${subMeta.badgeCls}">${subMeta.icon} ${escapeHtml(lbl(subMeta.fullSi || subMeta.si, subMeta.fullEn || subMeta.en, subMeta.fullTa || subMeta.ta))}</span>
                    ${p.isPro
                      ? `<span class="text-[10px] font-extrabold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-md">${locked ? '🔒 PRO' : 'PRO ✓'}</span>`
                      : `<span class="text-[10px] font-extrabold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-md">FREE</span>`
                    }
                  </div>

                  <h2 class="text-sm font-extrabold text-slate-900 dark:text-slate-100 leading-snug">${escapeHtml(locTitle)}</h2>

                  <div class="flex items-center gap-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <span>📝 ${lbl('ප්‍රශ්න', 'Questions', 'வினாக்கள்')}: ${p.questionCount}</span>
                    <span>⏱️ ${p.durationMin} ${lbl('මිනි.', 'min', 'நிமி.')}</span>
                  </div>
                </div>

                <!-- Best Score Badge Slot (between Questions/Time and Action Buttons) -->
                <div class="min-h-[24px] flex items-center mt-2 mb-2.5">
                  ${p.bestPct >= 0 ? `
                    <span class="inline-flex items-center gap-1 text-[10px] font-extrabold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                      🏆 Best: ${p.bestPct}%
                    </span>
                  ` : ''}
                </div>

                <div class="mt-auto">
                  ${locked ? `
                    <button onclick="promptProUpgrade('${safeTitle}')"
                      class="w-full py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/50 text-amber-700 dark:text-amber-300 text-xs font-extrabold hover:bg-amber-500/25 transition">
                      🔒 ${escapeHtml(lbl('PRO ලබාගෙන විවෘත කරන්න', 'Unlock with PRO', 'PRO மூலம் திறக்கவும்'))}
                    </button>
                  ` : `
                    <div class="grid grid-cols-2 gap-2">
                      <button onclick="launchPastPaper('${escapeHtml(p.id)}', 'study')"
                        class="py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-800 dark:text-sky-200 text-xs font-extrabold transition">
                        📖 ${escapeHtml(lbl('Study Mode', 'Study Mode', 'பயிற்சி முறை'))}
                      </button>
                      <button onclick="launchPastPaper('${escapeHtml(p.id)}', 'exam')"
                        class="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition shadow-sm">
                        ⏱️ ${escapeHtml(lbl('Exam Mode', 'Exam Mode', 'தேர்வு முறை'))}
                      </button>
                    </div>
                  `}
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `}

      ${renderAppFooter()}
    </div>
  `;
}

/*************************************************************************
 * 4. LAUNCH PAPER & FULL-SCREEN PAPER RUNNER (Study Mode + Real Exam Mode)
 *************************************************************************/
export async function launchPastPaper(paperId, mode = 'study') {
  clearPaperTimer();
  activeMode = mode === 'exam' ? 'exam' : 'study';
  paperAnswers = {};
  paperSubmitted = false;
  isLoadingPaper = true;

  appHooks.renderApp();
  window.scrollTo({ top: 0, behavior: 'smooth' });

  const res = await fetchPastPaperDetail(paperId);
  isLoadingPaper = false;

  if (!res.ok) {
    appHooks.renderApp();
    if (res.reason === 'pro_required') {
      const meta = appState.pastPapersCatalog.find(p => p.id === paperId);
      promptProUpgrade(meta ? pick(meta.title) : 'PRO Paper');
    } else {
      showToast(lbl('පත්‍රය විවෘත කිරීමට නොහැකි විය.', 'Unable to load paper.', 'வினாத்தாளை ஏற்ற முடியவில்லை.'), 'error');
    }
    return;
  }

  activePaper = res.paper;
  paperStartTs = Date.now();
  paperRemainingSec = (Number(activePaper.duration_min) || 45) * 60;

  if (activeMode === 'exam') {
    paperTimerId = setInterval(() => {
      paperRemainingSec--;
      const el = document.getElementById('pp-timer-badge');
      if (el) {
        el.textContent = `⏱️ ${formatMMSS(paperRemainingSec)}`;
        if (paperRemainingSec <= 60) el.classList.add('text-red-500', 'animate-pulse');
      }
      if (paperRemainingSec <= 0) {
        submitActivePastPaper();
      }
    }, 1000);
  }

  appHooks.renderApp();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

export function togglePastPaperFont() {
  const prevY = window.scrollY;
  readerFontLarge = !readerFontLarge;
  appHooks.renderApp();
  window.scrollTo(0, prevY);
}

function renderSingleQuestionCard(q, idx) {
  const textCls = readerFontLarge ? 'text-sm sm:text-base' : 'text-xs sm:text-sm';
  const chosen = paperAnswers[q.id];
  const reveal = paperSubmitted || (activeMode === 'study' && chosen !== undefined);

  // Real Exam Mode: Hide topic/theory spoilers until submitted
  const showTopicHint = activeMode === 'study' || paperSubmitted;
  const qNumLabel = lbl(
    `ප්‍රශ්නය ${String(idx + 1).padStart(2, '0')}`,
    `Question ${String(idx + 1).padStart(2, '0')}`,
    `வினா ${String(idx + 1).padStart(2, '0')}`
  );

  return `
    <article id="pp-card-${escapeHtml(q.id)}" class="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
      <div class="flex items-center justify-between gap-2">
        ${showTopicHint ? `
          <span class="text-[11px] font-extrabold text-amber-700 dark:text-amber-300">#${idx + 1}${q.topic ? ` • ${escapeHtml(pick(q.topic))}` : ''}</span>
        ` : `
          <span class="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 tracking-wide">${escapeHtml(qNumLabel)}</span>
        `}
        ${!reveal && chosen !== undefined ? `
          <span class="text-[10px] font-extrabold text-amber-700 dark:text-amber-300 bg-amber-500/15 px-2.5 py-0.5 rounded-full">✓ ${['A', 'B', 'C', 'D'][chosen]}</span>
        ` : ''}
      </div>

      <p class="${textCls} font-bold text-slate-900 dark:text-slate-100 leading-relaxed">${escapeHtml(pick(q.q))}</p>

      ${q.diagram_svg ? `<div class="flex justify-center p-3 rounded-xl bg-slate-900/60 overflow-x-auto">${q.diagram_svg}</div>` : ''}

      <div class="space-y-2">
        ${q.options.map((opt, oIdx) => {
          let cls = 'bg-slate-50 dark:bg-slate-900/70 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-amber-400';
          if (reveal) {
            if (oIdx === q.correct) cls = 'bg-emerald-50 dark:bg-emerald-950/75 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-bold';
            else if (oIdx === chosen) cls = 'bg-red-50 dark:bg-red-950/75 border-red-500 text-red-900 dark:text-red-200';
            else cls = 'opacity-55 border-slate-200 dark:border-slate-800';
          } else if (oIdx === chosen) {
            cls = 'bg-amber-50 dark:bg-amber-500/20 border-amber-500 text-amber-900 dark:text-amber-200 font-bold';
          }
          return `
            <button type="button" onclick="selectPastPaperAnswer('${escapeHtml(q.id)}', ${oIdx})"
              class="w-full text-left border rounded-xl px-4 py-3 ${textCls} transition flex items-center justify-between gap-2 ${cls}">
              <span><strong class="mr-1.5">${['A', 'B', 'C', 'D'][oIdx]}.</strong> ${escapeHtml(pick(opt))}</span>
              ${reveal && oIdx === q.correct ? '<span>✅</span>' : (reveal && oIdx === chosen ? '<span>❌</span>' : '')}
            </button>
          `;
        }).join('')}
      </div>

      ${reveal ? `
        <div class="p-3.5 rounded-xl bg-sky-50 dark:bg-slate-900/90 border border-sky-300/70 dark:border-sky-500/30 text-xs text-slate-800 dark:text-sky-100 leading-relaxed">
          <strong class="text-amber-700 dark:text-amber-300">${escapeHtml(t('shortcut_label'))}</strong> ${escapeHtml(pick(q.explanation))}
        </div>
      ` : ''}
    </article>
  `;
}

export function selectPastPaperAnswer(qId, optIdx) {
  if (paperSubmitted || !activePaper) return;
  if (activeMode === 'study' && paperAnswers[qId] !== undefined) return;

  const questions = activePaper.questions || [];
  const qIdx = questions.findIndex(item => item.id === qId);
  if (qIdx === -1) return;
  const q = questions[qIdx];

  const wasUnanswered = paperAnswers[qId] === undefined;
  paperAnswers[qId] = optIdx;

  if (wasUnanswered) {
    incrementDailyGoal(1);
  }

  if (activeMode === 'study' && optIdx !== q.correct) {
    addMistake(q);
  }

  // IN-PLACE DOM UPDATE: Zero scroll jump!
  const cardEl = document.getElementById(`pp-card-${qId}`);
  if (cardEl) {
    cardEl.outerHTML = renderSingleQuestionCard(q, qIdx);
    const answeredCount = Object.keys(paperAnswers).length;
    const total = questions.length;
    const pct = Math.round((answeredCount / Math.max(1, total)) * 100);

    const metaEl = document.getElementById('pp-answered-meta');
    if (metaEl) {
      metaEl.textContent = `${activeMode === 'exam' ? '⏱️ Exam Mode' : '📖 Study Mode'} • ${answeredCount}/${total}`;
    }
    const barEl = document.getElementById('pp-progress-bar');
    if (barEl) {
      barEl.style.width = `${pct}%`;
    }
    const submitBtn = document.getElementById('pp-submit-btn');
    if (submitBtn) {
      submitBtn.textContent = `${lbl('පත්‍රය අවසන් කර ලකුණු බලන්න', 'Finish & Save Score', 'முடித்து மதிப்பெண் பார்க்க')} (${answeredCount}/${total})`;
    }
    return;
  }

  const prevY = window.scrollY;
  appHooks.renderApp();
  window.scrollTo(0, prevY);
}

export async function submitActivePastPaper() {
  if (!activePaper || paperSubmitted) return;
  clearPaperTimer();
  paperSubmitted = true;

  const questions = activePaper.questions || [];
  let score = 0;
  questions.forEach(q => {
    const ans = paperAnswers[q.id];
    if (ans === q.correct) {
      score++;
    } else if (activeMode === 'exam') {
      addMistake(q);
    }
  });

  const elapsedSec = Math.max(1, Math.round((Date.now() - paperStartTs) / 1000));
  try {
    const { data } = await sb.rpc('submit_past_paper_attempt', {
      p_paper_id: activePaper.id,
      p_mode: activeMode,
      p_score: score,
      p_total: questions.length,
      p_time_spent_sec: elapsedSec
    });
    if (data?.ok) {
      appState.user.xp = Number(data.total_xp) || appState.user.xp;
      showToast(`🎉 ${score}/${questions.length} (${data.accuracy_pct}%) • +${data.xp_earned} XP`, 'success', 3500);
      fetchPastPapersCatalog(true);
      appHooks.updateHeaderUI();
    }
  } catch (err) {
    console.error('submit_past_paper_attempt error:', err);
  }

  appHooks.renderApp();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderFullScreenActivePaper() {
  const questions = activePaper.questions || [];
  const answeredCount = Object.keys(paperAnswers).length;
  const progressPct = Math.round((answeredCount / Math.max(1, questions.length)) * 100);

  let scoreCount = 0;
  if (paperSubmitted) {
    questions.forEach(q => { if (paperAnswers[q.id] === q.correct) scoreCount++; });
  }

  return `
    <div class="print-blocked-notice">
      🔒 IQ Guru Exam Papers are protected and cannot be printed.
    </div>

    <div class="protected-study-content pb-28 animate-fade-up"
      oncopy="return false" oncut="return false" oncontextmenu="return false">

      <!-- Sticky Full-Screen Exam Control Bar -->
      <div class="sticky top-[56px] z-20 bg-white/95 dark:bg-midnight-950/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 py-3 space-y-2 shadow-sm">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <button onclick="exitActivePaperToHall()" aria-label="Back"
              class="w-9 h-9 rounded-xl surface-subtle flex items-center justify-center font-bold text-slate-800 dark:text-white shrink-0">←</button>
            <div class="min-w-0">
              <h1 class="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">${escapeHtml(pick(activePaper.title))}</h1>
              <div id="pp-answered-meta" class="text-[11px] text-slate-500 dark:text-slate-400">
                ${activeMode === 'exam' ? '⏱️ Exam Mode' : '📖 Study Mode'} • ${answeredCount}/${questions.length}
              </div>
            </div>
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            <button onclick="togglePastPaperFont()" title="Text Size"
              class="px-2.5 py-1.5 rounded-xl surface-subtle text-xs font-extrabold text-slate-700 dark:text-slate-200">
              ${readerFontLarge ? 'A-' : 'A+'}
            </button>
            ${activeMode === 'exam' && !paperSubmitted ? `
              <span id="pp-timer-badge" class="px-2.5 py-1.5 rounded-xl surface-subtle font-mono text-xs font-extrabold text-amber-700 dark:text-amber-300">
                ⏱️ ${formatMMSS(paperRemainingSec)}
              </span>
            ` : ''}
          </div>
        </div>

        <!-- Thin Live Progress Bar -->
        <div class="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
          <div id="pp-progress-bar" class="h-full bg-emerald-500 transition-all duration-300" style="width: ${progressPct}%"></div>
        </div>
      </div>

      <!-- Main Question Stream -->
      <div class="p-4 sm:p-5 space-y-4">
        ${paperSubmitted ? `
          <div class="bg-emerald-500/15 border border-emerald-400/50 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="text-sm font-extrabold text-emerald-800 dark:text-emerald-300">
                ✅ ${escapeHtml(lbl('ප්‍රශ්න පත්‍රය සම්පූර්ණයි!', 'Paper Completed!', 'வினாத்தாள் நிறைவு!'))}
              </div>
              <div class="text-xs text-slate-700 dark:text-slate-200 mt-0.5">
                ${lbl('ඔබේ ලකුණු', 'Your Score', 'உங்கள் மதிப்பெண்')}: <strong>${scoreCount} / ${questions.length}</strong> (${Math.round((scoreCount / Math.max(1, questions.length)) * 100)}%)
              </div>
            </div>
            <div class="flex items-center gap-2">
              <button onclick="launchPastPaper('${escapeHtml(activePaper.id)}', '${activeMode}')"
                class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold">
                🔄 ${escapeHtml(lbl('නැවත කරන්න', 'Retry', 'மீண்டும்'))}
              </button>
              <button onclick="exitActivePaperToHall()"
                class="px-3.5 py-2 rounded-xl surface-subtle text-xs font-extrabold text-slate-700 dark:text-slate-200">
                ${escapeHtml(lbl('විභාග ශාලාවට', 'Exam Hall', 'தேர்வு மண்டபம்'))}
              </button>
            </div>
          </div>
        ` : ''}

        <div class="space-y-4">
          ${questions.map((q, idx) => renderSingleQuestionCard(q, idx)).join('')}
        </div>

        ${!paperSubmitted ? `
          <button id="pp-submit-btn" onclick="submitActivePastPaper()"
            class="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm shadow-lg transition">
            ${escapeHtml(lbl('පත්‍රය අවසන් කර ලකුණු බලන්න', 'Finish & Save Score', 'முடித்து மதிப்பெண் பார்க்க'))} (${answeredCount}/${questions.length})
          </button>
        ` : ''}
      </div>
    </div>
  `;
}

// Expose handlers globally for inline HTML onclick
window.openExamHall = openExamHall;
window.openPastPapersHub = openPastPapersHub;
window.openModelPapersHub = openModelPapersHub;
window.switchHubPaperType = switchHubPaperType;
window.setPastPaperCategory = setPastPaperCategory;
window.setPastPaperSubject = setPastPaperSubject;
window.launchPastPaper = launchPastPaper;
window.selectPastPaperAnswer = selectPastPaperAnswer;
window.submitActivePastPaper = submitActivePastPaper;
window.togglePastPaperFont = togglePastPaperFont;
window.exitActivePaperToHall = exitActivePaperToHall;
