/*************************************************************************
 * IQ Guru (IQ ගුරු) — Past Papers & Model Papers Hub
 * Strict separation: 'past_paper' vs 'model_paper' + Exam Category + Subject Filter
 * Fixes: Zero scroll-jump (in-place card update) + Clean Exam Mode (no topic spoilers)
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
  openModal,
  closeModal,
  showToast
} from './state-utils.js';
import { promptProUpgrade } from './dashboard-theory.js';

let activePaperType = 'past_paper'; // 'past_paper' | 'model_paper'
let activeExamCategory = 'ALL';
let activeSubject = 'ALL';          // 'ALL' | 'iq' | 'gk' | 'language' | 'special'
let activePaper = null;
let activeMode = 'study';           // 'study' | 'exam'
let paperAnswers = {};
let paperTimerId = null;
let paperRemainingSec = 0;
let paperStartTs = 0;
let paperSubmitted = false;
let readerFontLarge = false;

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
    si: 'සියලු විෂයන්', en: 'All Subjects', ta: 'அனைத்துப் பாடங்கள்',
    badgeCls: ''
  },
  {
    id: 'iq', icon: '🧠',
    si: 'බුද්ධි පරීක්ෂණය', en: 'IQ / Aptitude', ta: 'நுண்ணறிவு',
    badgeCls: 'bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300 border border-sky-300/60 dark:border-sky-400/30'
  },
  {
    id: 'gk', icon: '🌍',
    si: 'සාමාන්‍ය දැනීම', en: 'General Knowledge', ta: 'பொது அறிவு',
    badgeCls: 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-300/60 dark:border-emerald-400/30'
  },
  {
    id: 'language', icon: '✍️',
    si: 'භාෂාව සහ අවබෝධය', en: 'Language & Comp.', ta: 'மொழி & கிரகித்தல்',
    badgeCls: 'bg-fuchsia-100 dark:bg-fuchsia-500/20 text-fuchsia-800 dark:text-fuchsia-300 border border-fuchsia-300/60 dark:border-fuchsia-400/30'
  },
  {
    id: 'special', icon: '🏛️',
    si: 'විෂය විශේෂ', en: 'Subject Special', ta: 'சிறப்புப் பாடம்',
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

export async function openPapersHubByType(paperType = 'past_paper', initialCategory = 'ALL', initialSubject = 'ALL') {
  clearPaperTimer();
  activePaper = null;
  paperSubmitted = false;
  activePaperType = paperType === 'model_paper' ? 'model_paper' : 'past_paper';
  activeExamCategory = initialCategory || 'ALL';
  activeSubject = initialSubject || 'ALL';

  const loadingText = activePaperType === 'model_paper'
    ? lbl('ආදර්ශ ප්‍රශ්න පත්‍ර පූරණය වෙමින්...', 'Loading Model Papers...', 'மாதிரி வினாத்தாள்கள் ஏற்றப்படுகிறது...')
    : lbl('පසුගිය විභාග ප්‍රශ්න පත්‍ර පූරණය වෙමින්...', 'Loading Past Exam Papers...', 'கடந்தகால வினாத்தாள்கள் ஏற்றப்படுகிறது...');

  openModal(`
    <div class="p-6 text-center space-y-2">
      <div class="text-3xl animate-pulse">${activePaperType === 'model_paper' ? '📝' : '📜'}</div>
      <p class="text-xs font-bold text-slate-500 dark:text-slate-300">${escapeHtml(loadingText)}</p>
    </div>
  `);

  await fetchPastPapersCatalog();
  renderPapersHubModal();
}

export function openPastPapersHub(initialCategory = 'ALL') {
  return openPapersHubByType('past_paper', initialCategory, 'ALL');
}

export function openModelPapersHub(initialCategory = 'ALL') {
  return openPapersHubByType('model_paper', initialCategory, 'ALL');
}

export function switchHubPaperType(type) {
  activePaperType = type === 'model_paper' ? 'model_paper' : 'past_paper';
  activeExamCategory = 'ALL';
  activeSubject = 'ALL';
  renderPapersHubModal();
}

export function setPastPaperCategory(cat) {
  activeExamCategory = cat || 'ALL';
  activeSubject = 'ALL';
  renderPapersHubModal();
}

export function setPastPaperSubject(sub) {
  activeSubject = sub || 'ALL';
  renderPapersHubModal();
}

function renderPapersHubModal() {
  const isPro = appState.user.plan === 'pro';
  const allList = appState.pastPapersCatalog || [];
  const pastCount = allList.filter(p => p.paperType === 'past_paper' && p.questionCount > 0).length;
  const modelCount = allList.filter(p => p.paperType === 'model_paper' && p.questionCount > 0).length;

  const typeList = allList.filter(p => p.paperType === activePaperType && p.questionCount > 0);
  const examFiltered = activeExamCategory === 'ALL'
    ? typeList
    : typeList.filter(p => p.examCategory === activeExamCategory);

  const filtered = activeSubject === 'ALL'
    ? examFiltered
    : examFiltered.filter(p => (p.subject || 'iq') === activeSubject);

  const availableCats = EXAM_CATS.filter(c =>
    c.id === 'ALL' || typeList.some(p => p.examCategory === c.id)
  );

  // Show only subjects that actually have papers under the current exam selection (+ ALL)
  const availableSubjects = SUBJECT_DEFS.filter(s =>
    s.id === 'ALL' || examFiltered.some(p => (p.subject || 'iq') === s.id)
  );

  const isModel = activePaperType === 'model_paper';
  const modalTitle = isModel
    ? `📝 ${lbl('පෙරහුරු විභාග ශාලාව — ආදර්ශ පත්‍ර', 'Practice Exam Hall — Model Papers', 'பயிற்சித் தேர்வு — மாதிரி வினாத்தாள்கள்')}`
    : `📜 ${lbl('පසුගිය විභාග ප්‍රශ්න පත්‍ර (Past Papers)', 'Official Past Exam Papers', 'கடந்தகால வினாத்தாள்கள் (Past Papers)')}`;

  openModal(`
    <div class="p-4 sm:p-5 flex flex-col max-h-[88vh] space-y-3">
      <div class="flex items-center justify-between gap-2 shrink-0">
        <div class="min-w-0">
          <h3 class="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 leading-snug">
            ${escapeHtml(modalTitle)}
          </h3>
          <p class="text-[11px] text-slate-500 dark:text-slate-400">
            ${escapeHtml(lbl('විභාගය සහ විෂය තෝරා Study හෝ Exam Mode පුහුණු වන්න', 'Filter by Exam & Subject • Study or Timed Exam Mode', 'தேர்வு & பாடம் வாரியாகப் பயிற்சி செய்யுங்கள்'))}
          </p>
        </div>
        <button onclick="closePastPaperModal()" class="w-8 h-8 rounded-xl surface-subtle flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white shrink-0">✕</button>
      </div>

      <!-- 1. Strict Type Switcher: Past Papers vs Model Papers -->
      <div class="grid grid-cols-2 gap-1.5 bg-slate-200/80 dark:bg-slate-900/90 p-1 rounded-2xl shrink-0">
        <button onclick="switchHubPaperType('past_paper')"
          class="py-2 px-2 rounded-xl text-xs font-extrabold transition ${!isModel ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'}">
          📜 ${escapeHtml(lbl('පසුගිය පත්‍ර', 'Past Papers', 'கடந்தகாலம்'))} (${pastCount})
        </button>
        <button onclick="switchHubPaperType('model_paper')"
          class="py-2 px-2 rounded-xl text-xs font-extrabold transition ${isModel ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-600 dark:text-slate-400'}">
          📝 ${escapeHtml(lbl('ආදර්ශ පත්‍ර', 'Model Papers', 'மாதிரித் தாள்'))} (${modelCount})
        </button>
      </div>

      <!-- 2. Exam Category Chips -->
      <div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 shrink-0">
        ${availableCats.map(c => `
          <button onclick="setPastPaperCategory('${c.id}')"
            class="px-3 py-1.5 rounded-xl text-xs font-extrabold border shrink-0 transition ${activeExamCategory === c.id
              ? 'bg-amber-500 text-slate-950 border-amber-400'
              : 'surface-subtle text-slate-600 dark:text-slate-300 hover:border-amber-400'}">
            ${escapeHtml(lbl(c.si, c.en, c.ta))}
          </button>
        `).join('')}
      </div>

      <!-- 3. Subject Filter Chips (IQ | GK | Language | Special) -->
      ${availableSubjects.length > 2 ? `
        <div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 shrink-0">
          ${availableSubjects.map(s => {
            const cnt = s.id === 'ALL'
              ? examFiltered.length
              : examFiltered.filter(p => (p.subject || 'iq') === s.id).length;
            const isSel = activeSubject === s.id;
            return `
              <button onclick="setPastPaperSubject('${s.id}')"
                class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold border shrink-0 transition ${isSel
                  ? 'bg-sky-500 text-slate-950 border-sky-400'
                  : 'bg-slate-100/80 dark:bg-slate-900/70 border-slate-300/70 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-sky-400'}">
                ${s.icon} ${escapeHtml(lbl(s.si, s.en, s.ta))} (${cnt})
              </button>
            `;
          }).join('')}
        </div>
      ` : ''}

      <!-- 4. Papers List -->
      <div class="overflow-y-auto space-y-2.5 pr-1 flex-1">
        ${filtered.length === 0 ? `
          <div class="surface-subtle rounded-2xl p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            ${escapeHtml(lbl('මෙම කොටසට තවම පත්‍ර ඇතුළත් කර නැත.', 'No papers available in this section yet.', 'இந்தப் பிரிவில் இன்னும் வினாத்தாள்கள் இல்லை.'))}
          </div>
        ` : filtered.map(p => {
          const locked = p.isPro && !isPro;
          const locTitle = pick(p.title);
          const safeTitle = escapeHtml(locTitle).replace(/'/g, "\\'");
          const subMeta = getSubjectMeta(p.subject || 'iq');

          return `
            <div class="surface-subtle rounded-2xl p-3.5 border border-slate-200/80 dark:border-slate-700/70 space-y-2.5">
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap mb-1.5">
                  <span class="text-[10px] font-extrabold bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2 py-0.5 rounded-md">${escapeHtml(p.examCategory)} ${p.examYear}</span>
                  <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-md ${subMeta.badgeCls}">${subMeta.icon} ${escapeHtml(lbl(subMeta.si, subMeta.en, subMeta.ta))}</span>
                  ${p.isPro
                    ? `<span class="text-[10px] font-extrabold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-md">${locked ? '🔒 PRO' : 'PRO ✓'}</span>`
                    : `<span class="text-[10px] font-extrabold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-md">FREE</span>`
                  }
                  ${p.bestPct >= 0 ? `<span class="text-[10px] font-extrabold bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 px-2 py-0.5 rounded-md">Best: ${p.bestPct}%</span>` : ''}
                </div>
                <h4 class="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 leading-snug">${escapeHtml(locTitle)}</h4>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  ${lbl('ප්‍රශ්න', 'Questions', 'வினாக்கள்')}: ${p.questionCount} • ⏱️ ${p.durationMin} ${lbl('මිනි.', 'min', 'நிமி.')}
                </p>
              </div>

              ${locked ? `
                <button onclick="promptProUpgrade('${safeTitle}')"
                  class="w-full py-2 rounded-xl bg-amber-500/15 border border-amber-400/50 text-amber-700 dark:text-amber-300 text-xs font-extrabold hover:bg-amber-500/25 transition">
                  🔒 ${escapeHtml(lbl('PRO ලබාගෙන විවෘත කරන්න', 'Unlock with PRO', 'PRO மூலம் திறக்கவும்'))}
                </button>
              ` : `
                <div class="grid grid-cols-2 gap-2">
                  <button onclick="launchPastPaper('${escapeHtml(p.id)}', 'study')"
                    class="py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-800 dark:text-sky-200 text-xs font-extrabold transition">
                    📖 ${escapeHtml(lbl('Study Mode', 'Study Mode', 'பயிற்சி முறை'))}
                  </button>
                  <button onclick="launchPastPaper('${escapeHtml(p.id)}', 'exam')"
                    class="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition shadow-sm">
                    ⏱️ ${escapeHtml(lbl('Exam Mode', 'Exam Mode', 'தேர்வு முறை'))}
                  </button>
                </div>
              `}
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `);
}

export async function launchPastPaper(paperId, mode = 'study') {
  clearPaperTimer();
  activeMode = mode === 'exam' ? 'exam' : 'study';
  paperAnswers = {};
  paperSubmitted = false;

  const res = await fetchPastPaperDetail(paperId);
  if (!res.ok) {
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

  renderActivePastPaperModal(0);
}

export function togglePastPaperFont() {
  const prevScroll = document.getElementById('pp-questions-scroll')?.scrollTop || 0;
  readerFontLarge = !readerFontLarge;
  renderActivePastPaperModal(prevScroll);
}

function renderSingleQuestionCard(q, idx) {
  const textCls = readerFontLarge ? 'text-sm sm:text-base' : 'text-xs sm:text-sm';
  const chosen = paperAnswers[q.id];
  const reveal = paperSubmitted || (activeMode === 'study' && chosen !== undefined);

  const showTopicHint = activeMode === 'study' || paperSubmitted;
  const qNumLabel = lbl(`ප්‍රශ්නය ${String(idx + 1).padStart(2, '0')}`, `Question ${String(idx + 1).padStart(2, '0')}`, `வினா ${String(idx + 1).padStart(2, '0')}`);

  return `
    <article id="pp-card-${escapeHtml(q.id)}" class="surface-subtle rounded-2xl p-4 space-y-2.5 border border-slate-200/70 dark:border-slate-700/60">
      <div class="flex items-center justify-between gap-2">
        ${showTopicHint ? `
          <span class="text-[11px] font-extrabold text-amber-700 dark:text-amber-300">#${idx + 1}${q.topic ? ` • ${escapeHtml(pick(q.topic))}` : ''}</span>
        ` : `
          <span class="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 tracking-wide">${escapeHtml(qNumLabel)}</span>
        `}
        ${!reveal && chosen !== undefined ? `
          <span class="text-[10px] font-extrabold text-amber-700 dark:text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-full">✓ ${['A', 'B', 'C', 'D'][chosen]}</span>
        ` : ''}
      </div>

      <p class="${textCls} font-bold text-slate-900 dark:text-slate-100 leading-relaxed">${escapeHtml(pick(q.q))}</p>

      ${q.diagram_svg ? `<div class="flex justify-center p-2 rounded-xl bg-slate-900/60 overflow-x-auto">${q.diagram_svg}</div>` : ''}

      <div class="space-y-2">
        ${q.options.map((opt, oIdx) => {
          let cls = 'bg-white dark:bg-slate-900/70 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-amber-400';
          if (reveal) {
            if (oIdx === q.correct) cls = 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-bold';
            else if (oIdx === chosen) cls = 'bg-red-50 dark:bg-red-950/70 border-red-500 text-red-900 dark:text-red-200';
            else cls = 'opacity-55 border-slate-200 dark:border-slate-800';
          } else if (oIdx === chosen) {
            cls = 'bg-amber-50 dark:bg-amber-500/20 border-amber-500 text-amber-900 dark:text-amber-200 font-bold';
          }
          return `
            <button type="button" onclick="selectPastPaperAnswer('${escapeHtml(q.id)}', ${oIdx})"
              class="w-full text-left border rounded-xl px-3.5 py-2.5 ${textCls} transition flex items-center justify-between gap-2 ${cls}">
              <span><strong class="mr-1.5">${['A', 'B', 'C', 'D'][oIdx]}.</strong> ${escapeHtml(pick(opt))}</span>
              ${reveal && oIdx === q.correct ? '<span>✅</span>' : (reveal && oIdx === chosen ? '<span>❌</span>' : '')}
            </button>
          `;
        }).join('')}
      </div>

      ${reveal ? `
        <div class="p-3 rounded-xl bg-sky-50 dark:bg-slate-900/80 border border-sky-300/70 dark:border-sky-500/30 text-xs text-slate-800 dark:text-sky-100 leading-relaxed">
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

  const cardEl = document.getElementById(`pp-card-${qId}`);
  if (cardEl) {
    cardEl.outerHTML = renderSingleQuestionCard(q, qIdx);
    const answeredCount = Object.keys(paperAnswers).length;
    const total = questions.length;

    const metaEl = document.getElementById('pp-answered-meta');
    if (metaEl) {
      metaEl.textContent = `${activeMode === 'exam' ? '⏱️ Exam Mode' : '📖 Study Mode'} • ${answeredCount}/${total}`;
    }
    const submitBtn = document.getElementById('pp-submit-btn');
    if (submitBtn) {
      submitBtn.textContent = `${lbl('පත්‍රය අවසන් කර ලකුණු බලන්න', 'Finish & Save Score', 'முடித்து மதிப்பெண் பார்க்க')} (${answeredCount}/${total})`;
    }
    return;
  }

  const prevScroll = document.getElementById('pp-questions-scroll')?.scrollTop || 0;
  renderActivePastPaperModal(prevScroll);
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

  renderActivePastPaperModal(0);
}

function renderActivePastPaperModal(restoreScrollTop = 0) {
  if (!activePaper) return;
  const questions = activePaper.questions || [];
  const answeredCount = Object.keys(paperAnswers).length;

  let scoreCount = 0;
  if (paperSubmitted) {
    questions.forEach(q => { if (paperAnswers[q.id] === q.correct) scoreCount++; });
  }

  openModal(`
    <div class="protected-study-content p-4 sm:p-5 flex flex-col max-h-[90vh] space-y-3"
      oncopy="return false" oncut="return false" oncontextmenu="return false">
      <div class="flex items-center justify-between gap-2 shrink-0 pb-2 border-b border-slate-200 dark:border-slate-700/70">
        <div class="flex items-center gap-2 min-w-0">
          <button onclick="openPapersHubByType('${escapeHtml(activePaperType)}', '${escapeHtml(activeExamCategory)}', '${escapeHtml(activeSubject)}')" class="w-8 h-8 rounded-xl surface-subtle flex items-center justify-center font-bold shrink-0">←</button>
          <div class="min-w-0">
            <h3 class="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">${escapeHtml(pick(activePaper.title))}</h3>
            <div id="pp-answered-meta" class="text-[10px] text-slate-500 dark:text-slate-400">
              ${activeMode === 'exam' ? '⏱️ Exam Mode' : '📖 Study Mode'} • ${answeredCount}/${questions.length}
            </div>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button onclick="togglePastPaperFont()" title="Text Size"
            class="px-2 py-1 rounded-lg surface-subtle text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
            ${readerFontLarge ? 'A-' : 'A+'}
          </button>
          ${activeMode === 'exam' && !paperSubmitted ? `
            <span id="pp-timer-badge" class="px-2.5 py-1 rounded-lg surface-subtle font-mono text-xs font-extrabold text-amber-700 dark:text-amber-300">
              ⏱️ ${formatMMSS(paperRemainingSec)}
            </span>
          ` : ''}
          <button onclick="closePastPaperModal()" class="w-8 h-8 rounded-xl surface-subtle flex items-center justify-center text-slate-400 hover:text-white">✕</button>
        </div>
      </div>

      ${paperSubmitted ? `
        <div class="bg-emerald-500/15 border border-emerald-400/40 rounded-2xl p-3 flex items-center justify-between gap-3 shrink-0">
          <div>
            <div class="text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
              ✅ ${escapeHtml(lbl('පත්‍රය සම්පූර්ණයි!', 'Paper Completed!', 'வினாத்தாள் நிறைவு!'))}
            </div>
            <div class="text-[11px] text-slate-600 dark:text-slate-300">
              ${lbl('ලකුණු', 'Score', 'மதிப்பெண்')}: <strong>${scoreCount} / ${questions.length}</strong> (${Math.round((scoreCount / Math.max(1, questions.length)) * 100)}%)
            </div>
          </div>
          <button onclick="launchPastPaper('${escapeHtml(activePaper.id)}', '${activeMode}')"
            class="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold shrink-0">
            🔄 ${escapeHtml(lbl('නැවත', 'Retry', 'மீண்டும்'))}
          </button>
        </div>
      ` : ''}

      <div id="pp-questions-scroll" class="overflow-y-auto space-y-3.5 pr-1 flex-1">
        ${questions.map((q, idx) => renderSingleQuestionCard(q, idx)).join('')}
      </div>

      ${!paperSubmitted ? `
        <button id="pp-submit-btn" onclick="submitActivePastPaper()"
          class="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs sm:text-sm shrink-0 shadow">
          ${escapeHtml(lbl('පත්‍රය අවසන් කර ලකුණු බලන්න', 'Finish & Save Score', 'முடித்து மதிப்பெண் பார்க்க'))} (${answeredCount}/${questions.length})
        </button>
      ` : ''}
    </div>
  `);

  if (restoreScrollTop > 0) {
    const scrollEl = document.getElementById('pp-questions-scroll');
    if (scrollEl) scrollEl.scrollTop = restoreScrollTop;
  }
}

export function closePastPaperModal() {
  clearPaperTimer();
  activePaper = null;
  closeModal();
  appHooks.renderApp();
}

window.openPapersHubByType = openPapersHubByType;
window.openPastPapersHub = openPastPapersHub;
window.openModelPapersHub = openModelPapersHub;
window.switchHubPaperType = switchHubPaperType;
window.setPastPaperCategory = setPastPaperCategory;
window.setPastPaperSubject = setPastPaperSubject;
window.launchPastPaper = launchPastPaper;
window.selectPastPaperAnswer = selectPastPaperAnswer;
window.submitActivePastPaper = submitActivePastPaper;
window.togglePastPaperFont = togglePastPaperFont;
window.closePastPaperModal = closePastPaperModal;
