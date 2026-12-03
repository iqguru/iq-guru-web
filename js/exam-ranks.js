/*************************************************************************
 * IQ Guru (IQ ගුරු) — Timed Exam Room, Verified Attempt Save,
 *                     Result Analytics & Paginated Weekly Scoreboard
 * File: js/exam-ranks.js
 *************************************************************************/

import { escapeHtml } from './security-supabase.js';
import { MODEL_PAPERS } from './data.js';
import {
  appState,
  uiState,
  appHooks,
  syncProfileSafeUpdate,
  saveExamAttemptToDb,
  fetchLiveLeaderboard,
  addMistake,
  getLevelInfo,
  getCombinedLeaderboard,
  showToast,
  openModal,
  closeModal,
  renderSkeletonView,
  renderAppFooter
} from './state-utils.js';

/*************************************************************************
 * 1. TIMED MODEL PAPERS LIST
 *************************************************************************/
export function renderExamsList() {
  const isPro = appState.user.plan === 'pro';

  return `
    <div class="p-4 sm:p-5 space-y-4 animate-fade-up">
      <div>
        <h1 class="text-xl font-extrabold text-slate-900 dark:text-white">⏱️ විභාග ශාලාව (Timed Model Papers)</h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">සැබෑ තරග විභාග කාල සීමාවට අනුව ප්‍රශ්න පත්‍ර සම්පූර්ණ කරන්න.</p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        ${MODEL_PAPERS.map(p => {
          const locked = p.isPro && !isPro;
          const prevAttempt = appState.completedPapers.find(c => c.paperId === p.id);
          return `
            <article class="surface-card rounded-2xl p-4 flex flex-col justify-between ${locked ? 'opacity-85' : ''}">
              <div>
                <div class="flex items-center justify-between mb-1.5">
                  <span class="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${locked ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-400/40' : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'}">${p.badge}</span>
                  <span class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">${p.examType}</span>
                </div>
                <h2 class="text-sm font-extrabold text-slate-900 dark:text-white">${p.title}</h2>
                <p class="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">${p.note}</p>
                <div class="text-[10px] text-slate-500 dark:text-slate-400 mt-2">📅 ${p.updated}</div>
              </div>

              <div class="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700/60">
                <div class="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 mb-3">
                  <span>📝 ප්‍රශ්න ${p.questions.length} • ⏱️ විනාඩි ${Math.round(p.durationSec / 60)}</span>
                  ${prevAttempt ? `<span class="text-emerald-600 dark:text-emerald-400 font-extrabold">${prevAttempt.pct}%</span>` : ''}
                </div>
                <button onclick="${locked ? `promptProUpgrade('${p.title}')` : `startExam('${p.id}')`}"
                  class="w-full py-2.5 rounded-xl text-xs font-extrabold transition ${locked ? 'surface-subtle text-amber-800 dark:text-amber-300 border-amber-400/50' : 'gold-gradient text-midnight-950 shadow-md hover:brightness-105 active:scale-[0.98]'}">
                  ${locked ? '🔒 PRO සැලසුමෙන් Unlock කරන්න' : (prevAttempt ? 'නැවත විභාගය කරන්න ↻' : 'විභාගය ආරම්භ කරන්න ▶')}
                </button>
              </div>
            </article>
          `;
        }).join('')}
      </div>

      ${renderAppFooter()}
    </div>
  `;
}

/*************************************************************************
 * 2. TIMED EXAM ROOM & COUNTDOWN TIMER
 *************************************************************************/
function formatTime(sec) {
  const safe = Math.max(0, sec);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function startExam(paperId) {
  const paper = MODEL_PAPERS.find(p => p.id === paperId);
  if (!paper) return;

  if (paper.isPro && appState.user.plan !== 'pro') {
    if (typeof window.promptProUpgrade === 'function') {
      window.promptProUpgrade(paper.title);
    }
    return;
  }

  uiState.activeExam = {
    paper,
    currentIndex: 0,
    answers: {},
    marked: {},
    remainingSec: paper.durationSec,
    startedAt: Date.now(),
    submitted: false,
    isFinalizing: false,
    savedToDb: false,
    result: null
  };

  if (uiState.examTimerInterval) {
    clearInterval(uiState.examTimerInterval);
    uiState.examTimerInterval = null;
  }

  uiState.examTimerInterval = setInterval(() => {
    const exam = uiState.activeExam;
    if (!exam || exam.submitted || exam.isFinalizing) {
      clearInterval(uiState.examTimerInterval);
      uiState.examTimerInterval = null;
      return;
    }

    exam.remainingSec--;
    const timerEl = document.getElementById('exam-timer-display');
    if (timerEl) {
      timerEl.textContent = formatTime(exam.remainingSec);
      if (exam.remainingSec <= 120) {
        timerEl.classList.add('text-red-500', 'animate-pulse');
      }
    }

    if (exam.remainingSec <= 0) {
      clearInterval(uiState.examTimerInterval);
      uiState.examTimerInterval = null;
      showToast('කාලය අවසන්! පිළිතුරු ස්වයංක්‍රීයව Submit විය.', 'info');
      finalizeExamWithSkeleton();
    }
  }, 1000);

  appHooks.renderApp();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

export function setExamQuestionIndex(idx) {
  const exam = uiState.activeExam;
  if (!exam || exam.submitted) return;
  if (idx >= 0 && idx < exam.paper.questions.length) {
    exam.currentIndex = idx;
    appHooks.renderApp();
  }
}

export function prevExamQuestion() {
  const exam = uiState.activeExam;
  if (!exam || exam.submitted || exam.currentIndex <= 0) return;
  exam.currentIndex--;
  appHooks.renderApp();
}

export function nextExamQuestion() {
  const exam = uiState.activeExam;
  if (!exam || exam.submitted || exam.currentIndex >= exam.paper.questions.length - 1) return;
  exam.currentIndex++;
  appHooks.renderApp();
}

export function selectExamOption(optIdx) {
  const exam = uiState.activeExam;
  if (!exam || exam.submitted) return;
  exam.answers[exam.currentIndex] = optIdx;
  appHooks.renderApp();
}

export function toggleMarkReview() {
  const exam = uiState.activeExam;
  if (!exam || exam.submitted) return;
  exam.marked[exam.currentIndex] = !exam.marked[exam.currentIndex];
  appHooks.renderApp();
}

export function confirmExitExam() {
  openModal(`
    <div class="p-6 text-center">
      <div class="text-3xl mb-2">⚠️</div>
      <h3 class="text-base font-extrabold text-slate-900 dark:text-white">විභාගයෙන් ඉවත් වන්නද?</h3>
      <p class="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
        ඔබ දැන් ඉවත් වුවහොත් මෙම උත්සාහයේ පිළිතුරු සහ කාලය සුරැකෙන්නේ නැත.
      </p>
      <div class="flex gap-2.5 mt-5">
        <button onclick="closeModal()" class="flex-1 surface-subtle text-slate-700 dark:text-slate-200 text-xs font-bold py-3 rounded-xl">දිගටම කරන්න</button>
        <button onclick="exitExamConfirmed()" class="flex-1 bg-red-600 hover:bg-red-500 text-white text-xs font-extrabold py-3 rounded-xl">ඔව්, ඉවත් වන්න</button>
      </div>
    </div>
  `);
}

export function exitExamConfirmed() {
  if (uiState.examTimerInterval) {
    clearInterval(uiState.examTimerInterval);
    uiState.examTimerInterval = null;
  }
  uiState.activeExam = null;
  closeModal();
  showToast('විභාගය අවලංගු කර ආපසු පැමිණියා.', 'info');
  appHooks.navigateTo('exams', false);
}

export function confirmSubmitExam() {
  const exam = uiState.activeExam;
  if (!exam || exam.submitted) return;
  const total = exam.paper.questions.length;
  const answered = Object.keys(exam.answers).length;
  const unanswered = total - answered;

  openModal(`
    <div class="p-6 text-center">
      <div class="text-3xl mb-2">📝</div>
      <h3 class="text-base font-extrabold text-slate-900 dark:text-white">විභාගය Submit කරන්නද?</h3>
      <div class="grid grid-cols-2 gap-2 mt-3 text-xs">
        <div class="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-500/40 rounded-xl p-2.5">
          <div class="text-lg font-extrabold text-emerald-700 dark:text-emerald-400">${answered}</div>
          <div class="text-slate-600 dark:text-slate-300">පිළිතුරු දුන්</div>
        </div>
        <div class="bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-500/40 rounded-xl p-2.5">
          <div class="text-lg font-extrabold text-amber-700 dark:text-amber-400">${unanswered}</div>
          <div class="text-slate-600 dark:text-slate-300">ඉතිරි ප්‍රශ්න</div>
        </div>
      </div>
      <div class="flex gap-2.5 mt-5">
        <button onclick="closeModal()" class="flex-1 surface-subtle text-slate-700 dark:text-slate-200 text-xs font-bold py-3 rounded-xl">නැවත බලන්න</button>
        <button onclick="closeModal(); finalizeExamWithSkeleton();" class="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold py-3 rounded-xl">ඔව්, Submit කරන්න ✓</button>
      </div>
    </div>
  `);
}

export function finalizeExamWithSkeleton() {
  const exam = uiState.activeExam;
  if (!exam || exam.submitted || exam.isFinalizing) return;

  exam.isFinalizing = true;
  if (uiState.examTimerInterval) {
    clearInterval(uiState.examTimerInterval);
    uiState.examTimerInterval = null;
  }

  const main = document.getElementById('main-content');
  if (main) {
    main.innerHTML = renderSkeletonView('ලකුණු විශ්ලේෂණය කර Supabase හි සුරකිමින් පවතී...');
  }

  setTimeout(() => {
    finalizeExam();
  }, 220);
}

async function finalizeExam() {
  const exam = uiState.activeExam;
  if (!exam || exam.submitted) return;

  const { paper, answers, startedAt } = exam;
  const total = paper.questions.length;
  let correct = 0;
  let wrong = 0;
  let skipped = 0;

  paper.questions.forEach((q, idx) => {
    const chosen = answers[idx];
    if (chosen === undefined) skipped++;
    else if (chosen === q.correct) correct++;
    else {
      wrong++;
      addMistake(q);
    }
  });

  const elapsedSec = Math.max(10, Math.round((Date.now() - startedAt) / 1000));
  const avgSpeed = Math.round(elapsedSec / total);
  const pct = Math.round((correct / total) * 100);
  const xpEarned = correct * 20 + 30;
  const nextXp = appState.user.xp + xpEarned;

  // Save both XP and Exam Attempt to Supabase and verify persistence
  const [xpRes, attemptRes] = await Promise.all([
    syncProfileSafeUpdate({ xp_points: nextXp }),
    saveExamAttemptToDb({
      paperId: paper.id,
      score: correct,
      total,
      pct,
      avgSpeed,
      xpEarned
    })
  ]);

  if (xpRes.ok) {
    appState.user.xp = nextXp;
  }

  if (attemptRes.ok) {
    appState.completedPapers.unshift({
      paperId: paper.id,
      title: paper.title,
      score: correct,
      total,
      pct,
      avgSpeed,
      date: new Date().toLocaleDateString('si-LK')
    });
    showToast('විභාග ප්‍රතිඵල සහ XP සාර්ථකව Supabase හි සුරැකුණා! ✓', 'success', 3200);
  }

  exam.savedToDb = Boolean(xpRes.ok && attemptRes.ok);
  exam.submitted = true;
  exam.isFinalizing = false;
  exam.result = { correct, wrong, skipped, total, pct, avgSpeed, xpEarned };

  appHooks.renderApp();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

export function exitExamResultTo(tab) {
  uiState.activeExam = null;
  appHooks.navigateTo(tab);
}

export function renderExamRoom() {
  const exam = uiState.activeExam;
  if (!exam) return renderExamsList();
  if (exam.submitted) return renderExamResult();

  const { paper, currentIndex, answers, marked, remainingSec } = exam;
  const q = paper.questions[currentIndex];
  const total = paper.questions.length;
  const answeredCount = Object.keys(answers).length;

  return `
    <div class="min-h-[calc(100vh-58px)] flex flex-col">
      <div class="bg-slate-100 dark:bg-midnight-950 border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between gap-2">
        <div class="min-w-0">
          <h1 class="text-xs sm:text-sm font-extrabold text-amber-700 dark:text-gold-400 truncate">${paper.title}</h1>
          <div class="text-[11px] text-slate-500 dark:text-slate-400">ප්‍රශ්නය ${currentIndex + 1} / ${total} • පිළිතුරු දුන්: ${answeredCount}</div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <div class="bg-white dark:bg-midnight-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5">
            <span class="text-xs">⏱️</span>
            <span id="exam-timer-display" class="text-sm font-extrabold font-mono ${remainingSec <= 120 ? 'text-red-500 animate-pulse' : 'text-slate-900 dark:text-white'}">${formatTime(remainingSec)}</span>
          </div>
          <button onclick="confirmExitExam()" class="bg-red-100 hover:bg-red-200 dark:bg-red-950/70 border border-red-300 dark:border-red-500/40 text-red-700 dark:text-red-300 text-xs font-bold px-2.5 py-1.5 rounded-xl">ඉවත්වන්න</button>
          <button onclick="confirmSubmitExam()" class="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-1.5 rounded-xl">Submit</button>
        </div>
      </div>

      <div class="w-full h-1.5 bg-slate-200 dark:bg-midnight-950">
        <div class="h-full gold-gradient transition-all duration-300" style="width: ${Math.round(((currentIndex + 1) / total) * 100)}%"></div>
      </div>

      <div class="p-4 sm:p-5 flex-1 space-y-4">
        <div class="flex flex-wrap gap-1.5">
          ${paper.questions.map((_, idx) => {
            let cls = 'bg-white dark:bg-midnight-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700';
            if (answers[idx] !== undefined) cls = 'bg-emerald-100 dark:bg-emerald-600/30 text-emerald-800 dark:text-emerald-300 border-emerald-400 dark:border-emerald-500/60';
            if (marked[idx]) cls = 'bg-amber-100 dark:bg-amber-500/30 text-amber-800 dark:text-amber-300 border-amber-400';
            if (idx === currentIndex) cls += ' ring-2 ring-amber-500 dark:ring-gold-400 font-extrabold';
            return `<button onclick="setExamQuestionIndex(${idx})" class="w-8 h-8 rounded-lg border text-xs font-bold transition ${cls}">${idx + 1}</button>`;
          }).join('')}
        </div>

        <div class="surface-card rounded-2xl p-4 sm:p-5">
          <div class="flex items-center justify-between mb-2.5">
            <span class="text-[10px] font-extrabold text-amber-800 dark:text-gold-400 bg-amber-100 dark:bg-gold-400/15 px-2.5 py-0.5 rounded-full">${q.topic}</span>
            <button onclick="toggleMarkReview()" class="text-[11px] font-bold px-2.5 py-1 rounded-lg border transition ${marked[currentIndex] ? 'bg-amber-100 dark:bg-amber-500/20 border-amber-400 text-amber-800 dark:text-amber-300' : 'surface-subtle text-slate-500 dark:text-slate-400'}">
              ${marked[currentIndex] ? '★ සලකුණු කළා' : '☆ පසුව බලන්න'}
            </button>
          </div>
          <p class="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed">${q.q}</p>
        </div>

        <div class="space-y-2.5">
          ${q.options.map((opt, oIdx) => {
            const isSelected = answers[currentIndex] === oIdx;
            return `
              <button onclick="selectExamOption(${oIdx})"
                class="w-full text-left rounded-2xl p-3.5 border transition flex items-center gap-3 ${isSelected ? 'bg-amber-50 dark:bg-gold-400/20 border-amber-500 dark:border-gold-400 text-slate-900 dark:text-white font-bold shadow-sm' : 'surface-card text-slate-800 dark:text-slate-200 hover:border-amber-400'}">
                <span class="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 ${isSelected ? 'gold-gradient text-midnight-950' : 'bg-slate-100 dark:bg-midnight-950 text-amber-700 dark:text-gold-400'}">${['A', 'B', 'C', 'D'][oIdx]}</span>
                <span class="text-sm">${opt}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <div class="sticky bottom-0 bg-white/95 dark:bg-midnight-950/95 border-t border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between gap-3">
        <button ${currentIndex === 0 ? 'disabled' : ''} onclick="prevExamQuestion()"
          class="flex-1 py-3 rounded-xl surface-subtle text-xs font-extrabold text-slate-800 dark:text-white disabled:opacity-40">
          ← පෙර ප්‍රශ්නය
        </button>
        ${currentIndex < total - 1 ? `
          <button onclick="nextExamQuestion()" class="flex-1 py-3 rounded-xl gold-gradient text-midnight-950 text-xs font-extrabold shadow">
            ඊළඟ ප්‍රශ්නය →
          </button>
        ` : `
          <button onclick="confirmSubmitExam()" class="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow">
            විභාගය අවසන් කරන්න ✓
          </button>
        `}
      </div>
    </div>
  `;
}

/*************************************************************************
 * 3. EXAM RESULT ANALYTICS (PRINT-READY)
 *************************************************************************/
function renderExamResult() {
  const { paper, answers, result, savedToDb } = uiState.activeExam;
  const lvl = getLevelInfo(appState.user.xp);
  const passed = result.pct >= 60;
  const speedGood = result.avgSpeed <= 55;
  const dashOffset = 283 - (283 * result.pct) / 100;

  return `
    <div class="p-4 sm:p-5 space-y-4 animate-fade-up pb-12">
      <section class="surface-card rounded-3xl p-5 text-center gold-glow">
        <div class="flex items-center justify-between mb-2 no-print">
          <span class="text-xs font-extrabold ${passed ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/60' : 'text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60'} px-3 py-1 rounded-full">
            ${passed ? '✅ සමත් (PASS)' : '📈 තව පුහුණුව අවශ්‍යයි'}
          </span>
          <button onclick="window.print()" class="surface-subtle hover:border-amber-400 text-xs font-bold text-slate-700 dark:text-gold-400 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
            <span>🖨️</span><span>Print</span>
          </button>
        </div>

        <h1 class="text-lg font-extrabold text-slate-900 dark:text-white mt-1">${paper.title}</h1>

        <div class="relative w-32 h-32 mx-auto my-4">
          <svg class="w-full h-full -rotate-90" viewBox="0 0 100 100" role="img" aria-label="ලකුණු ප්‍රතිශතය ${result.pct}%">
            <circle cx="50" cy="50" r="45" stroke="currentColor" class="text-slate-200 dark:text-midnight-700" stroke-width="8" fill="none"/>
            <circle cx="50" cy="50" r="45" stroke="${passed ? '#10B981' : '#F5C542'}" stroke-width="8" fill="none"
              stroke-dasharray="283" stroke-dashoffset="${dashOffset}" stroke-linecap="round"/>
          </svg>
          <div class="absolute inset-0 flex flex-col items-center justify-center">
            <span class="text-2xl font-extrabold text-slate-900 dark:text-white">${result.pct}%</span>
            <span class="text-[10px] text-slate-500 dark:text-slate-400">${result.correct}/${result.total} නිවැරදි</span>
          </div>
        </div>

        <div class="inline-flex items-center gap-2 bg-amber-100 dark:bg-gold-400/15 border border-amber-300 dark:border-gold-400/40 rounded-full px-4 py-1 text-xs font-extrabold text-amber-800 dark:text-gold-300">
          <span>⚡ +${result.xpEarned} XP</span><span>•</span><span>Level ${lvl.level} (${lvl.title})</span>
        </div>

        ${!savedToDb ? `
          <div class="mt-2.5 text-[11px] font-semibold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-500/40 rounded-xl px-3 py-1.5">
            ⚠️ ප්‍රතිඵල Database හි සුරැකීමේ ගැටලුවක් ඇති විය — කරුණාකර Supabase Schema පරීක්ෂා කරන්න.
          </div>
        ` : ''}

        <div class="grid grid-cols-3 gap-2 mt-4">
          <div class="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/30 rounded-xl p-2.5">
            <div class="text-base font-extrabold text-emerald-700 dark:text-emerald-400">${result.correct}</div>
            <div class="text-[10px] text-slate-600 dark:text-slate-300">නිවැරදි</div>
          </div>
          <div class="bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-500/30 rounded-xl p-2.5">
            <div class="text-base font-extrabold text-red-700 dark:text-red-400">${result.wrong}</div>
            <div class="text-[10px] text-slate-600 dark:text-slate-300">වැරදි</div>
          </div>
          <div class="surface-subtle rounded-xl p-2.5">
            <div class="text-base font-extrabold text-slate-700 dark:text-slate-300">${result.skipped}</div>
            <div class="text-[10px] text-slate-500 dark:text-slate-400">මඟහැරි</div>
          </div>
        </div>
      </section>

      <section class="surface-subtle rounded-2xl p-4">
        <h2 class="text-sm font-extrabold text-slate-900 dark:text-white mb-2">⏱️ වේගය සහ නිරවද්‍යතා විශ්ලේෂණය</h2>
        <div class="flex items-center justify-between text-xs mb-1.5">
          <span class="text-slate-700 dark:text-slate-300">සාමාන්‍ය වේගය: <strong class="${speedGood ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}">තත්පර ${result.avgSpeed} / ප්‍රශ්නයකට</strong></span>
          <span class="text-slate-500 dark:text-slate-400">ඉලක්කය: 55s</span>
        </div>
        <div class="w-full h-2.5 bg-slate-200 dark:bg-midnight-950 rounded-full overflow-hidden mb-2.5">
          <div class="h-full ${speedGood ? 'bg-emerald-500' : 'bg-amber-500'} rounded-full" style="width: ${Math.min(100, Math.round((result.avgSpeed / 90) * 100))}%"></div>
        </div>
        <p class="text-xs leading-relaxed ${speedGood ? 'text-emerald-800 dark:text-emerald-200' : 'text-amber-800 dark:text-amber-200'}">
          ${speedGood
            ? '🎯 විශිෂ්ටයි! ඔබගේ වේගය තරග විභාග ඉලක්කයට (55s) වඩා වේගවත්. දැන් නිරවද්‍යතාව 90%+ කරා ගෙන යන්න.'
            : '💡 තරග විභාගයේදී කාලය කළමනාකරණය ඉතා වැදගත්. IQ Theory කෙටි ක්‍රම භාවිතයෙන් තත්පර 55ට අඩු කරගන්න.'}
        </p>
        ${result.wrong > 0 ? `
          <div class="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-red-800 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-500/30 rounded-xl p-2.5">
            <span>🧠 වැරදුණු ප්‍රශ්න ${result.wrong} Smart Mistake Bank එකට සුරැකුණා.</span>
            <button onclick="openMistakeBankModal(1)" class="no-print underline font-extrabold shrink-0">බලන්න</button>
          </div>
        ` : ''}
      </section>

      <section class="space-y-2.5">
        <h2 class="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">ප්‍රශ්න විවරණය (Shortcuts සමඟ)</h2>
        ${paper.questions.map((q, idx) => {
          const chosen = answers[idx];
          const isCorrect = chosen === q.correct;
          return `
            <details open class="surface-subtle rounded-2xl p-3.5">
              <summary class="cursor-pointer flex items-start justify-between gap-2 text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                <span>${idx + 1}. ${q.q}</span>
                <span class="shrink-0">${chosen === undefined ? '⚪' : (isCorrect ? '✅' : '❌')}</span>
              </summary>
              <div class="mt-2.5 pt-2.5 border-t border-slate-200 dark:border-slate-700/70 space-y-1 text-xs">
                <div><span class="text-slate-500 dark:text-slate-400">ඔබේ පිළිතුර:</span> <strong class="${isCorrect ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}">${chosen !== undefined ? q.options[chosen] : 'පිළිතුරු දී නැත'}</strong></div>
                <div><span class="text-slate-500 dark:text-slate-400">නිවැරදි පිළිතුර:</span> <strong class="text-emerald-600 dark:text-emerald-400">${q.options[q.correct]}</strong></div>
                <div class="bg-sky-50 dark:bg-midnight-950/80 p-2.5 rounded-xl text-slate-800 dark:text-sky-100 mt-1.5"><strong class="text-amber-700 dark:text-gold-400">💡 කෙටි ක්‍රමය:</strong> ${q.explanation}</div>
              </div>
            </details>
          `;
        }).join('')}
      </section>

      <div class="grid grid-cols-2 gap-3 pt-2 no-print">
        <button onclick="exitExamResultTo('ranks')" class="py-3 rounded-xl surface-card text-amber-700 dark:text-gold-400 text-xs font-extrabold">🏆 Scoreboard බලන්න</button>
        <button onclick="exitExamResultTo('dashboard')" class="py-3 rounded-xl gold-gradient text-midnight-950 text-xs font-extrabold">මුල් පිටුවට යන්න</button>
      </div>
    </div>
  `;
}

/*************************************************************************
 * 4. LIVE PAGINATED WEEKLY SCOREBOARD
 *************************************************************************/
export async function setRankFilter(filter) {
  uiState.rankFilter = filter;
  uiState.rankPage = 1;
  await fetchLiveLeaderboard(filter);
  appHooks.renderApp();
}

export function changeRankPage(delta) {
  uiState.rankPage = Math.max(1, uiState.rankPage + delta);
  appHooks.renderApp();
}

export async function refreshLeaderboard() {
  await fetchLiveLeaderboard(uiState.rankFilter);
  appHooks.renderApp();
  showToast('Scoreboard යාවත්කාලීන විය!', 'info', 1800);
}

export function renderScoreboard() {
  const filters = ['සියලුම', 'MSO 2026', 'SLFS 2026', 'පුස්තකාලයාධිපති', 'General IQ'];
  const combined = getCombinedLeaderboard();
  const filtered = uiState.rankFilter === 'සියලුම'
    ? combined
    : combined.filter(u => u.exam === uiState.rankFilter || u.isMe);

  const totalPages = Math.max(1, Math.ceil(filtered.length / uiState.RANKS_PER_PAGE));
  if (uiState.rankPage > totalPages) uiState.rankPage = 1;
  const startIdx = (uiState.rankPage - 1) * uiState.RANKS_PER_PAGE;
  const pageItems = filtered.slice(startIdx, startIdx + uiState.RANKS_PER_PAGE);
  const top3 = filtered.slice(0, 3);

  return `
    <div class="p-4 sm:p-5 space-y-4 animate-fade-up">
      <div class="flex items-center justify-between gap-2">
        <div>
          <h1 class="text-xl font-extrabold text-slate-900 dark:text-white">🏆 සතිපතා ලකුණු පුවරුව</h1>
          <p class="text-[11px] text-slate-500 dark:text-slate-400">Supabase සජීවී දත්ත • සෑම සතියකම අලුත් වේ</p>
        </div>
        <button onclick="refreshLeaderboard()"
          class="surface-subtle hover:border-amber-400 rounded-xl px-3 py-1.5 text-[11px] font-bold text-amber-700 dark:text-gold-400 shrink-0">
          ↻ Refresh
        </button>
      </div>

      <div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        ${filters.map(f => `
          <button onclick="setRankFilter('${f}')"
            class="px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 border transition ${uiState.rankFilter === f ? 'gold-gradient text-midnight-950 border-gold-400' : 'surface-subtle text-slate-600 dark:text-slate-300'}">
            ${f}
          </button>
        `).join('')}
      </div>

      ${top3.length >= 3 && uiState.rankPage === 1 ? `
        <div class="grid grid-cols-3 gap-2 items-end pt-3 pb-1">
          <div class="surface-subtle rounded-2xl p-2.5 text-center">
            <div class="text-xl">🥈</div>
            <div class="text-xs font-bold text-slate-900 dark:text-white truncate mt-1">${escapeHtml(top3[1].nickname)}</div>
            <div class="text-[10px] text-slate-500 dark:text-slate-400 truncate">${escapeHtml(top3[1].exam)}</div>
            <div class="text-xs font-extrabold text-slate-700 dark:text-slate-200 mt-1">${top3[1].xp} XP</div>
          </div>
          <div class="surface-card rounded-2xl p-3 text-center border-amber-400 dark:border-gold-400 gold-glow -mt-3">
            <div class="text-2xl">👑</div>
            <div class="text-xs font-extrabold text-amber-700 dark:text-gold-400 truncate mt-1">${escapeHtml(top3[0].nickname)}</div>
            <div class="text-[10px] text-slate-600 dark:text-slate-300 truncate">${escapeHtml(top3[0].exam)}</div>
            <div class="text-sm font-extrabold text-slate-900 dark:text-white mt-1">${top3[0].xp} XP</div>
          </div>
          <div class="surface-subtle rounded-2xl p-2.5 text-center">
            <div class="text-xl">🥉</div>
            <div class="text-xs font-bold text-slate-900 dark:text-white truncate mt-1">${escapeHtml(top3[2].nickname)}</div>
            <div class="text-[10px] text-slate-500 dark:text-slate-400 truncate">${escapeHtml(top3[2].exam)}</div>
            <div class="text-xs font-extrabold text-amber-700 dark:text-amber-300 mt-1">${top3[2].xp} XP</div>
          </div>
        </div>
      ` : ''}

      <div class="space-y-2">
        ${pageItems.map((u, localIdx) => {
          const rankNum = startIdx + localIdx + 1;
          const uLvl = getLevelInfo(u.xp);
          return `
            <div class="rounded-2xl p-3 flex items-center justify-between border ${u.isMe ? 'bg-amber-50 dark:bg-gold-400/15 border-amber-400 dark:border-gold-400 gold-glow' : 'surface-subtle'}">
              <div class="flex items-center gap-3 min-w-0">
                <span class="w-7 text-center text-xs font-extrabold ${rankNum <= 3 ? 'text-amber-600 dark:text-gold-400' : 'text-slate-500 dark:text-slate-400'}">#${rankNum}</span>
                <div class="min-w-0">
                  <div class="text-xs sm:text-sm font-bold truncate ${u.isMe ? 'text-amber-900 dark:text-gold-300' : 'text-slate-900 dark:text-white'}">${escapeHtml(u.nickname)}</div>
                  <div class="text-[10px] text-slate-500 dark:text-slate-400">${escapeHtml(u.exam)} • Lvl ${uLvl.level} ${u.accuracy > 0 ? `• ${u.accuracy}% නිරවද්‍ය` : ''}</div>
                </div>
              </div>
              <div class="text-xs font-extrabold text-slate-900 dark:text-white bg-white dark:bg-midnight-950/80 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0">${u.xp} XP</div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="flex items-center justify-between pt-2 text-xs">
        <button ${uiState.rankPage <= 1 ? 'disabled' : ''} onclick="changeRankPage(-1)"
          class="px-3.5 py-2 rounded-xl surface-subtle font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40">← පෙර පිටුව</button>
        <span class="font-semibold text-slate-500 dark:text-slate-400">පිටුව ${uiState.rankPage} / ${totalPages}</span>
        <button ${uiState.rankPage >= totalPages ? 'disabled' : ''} onclick="changeRankPage(1)"
          class="px-3.5 py-2 rounded-xl surface-subtle font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40">ඊළඟ පිටුව →</button>
      </div>

      ${renderAppFooter()}
    </div>
  `;
}