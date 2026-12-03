/*************************************************************************
 * IQ Guru (IQ ගුරු) — Trilingual Timed Exam Room, Mandatory All-Answer,
 *                     WhatsApp Score+Referral Share & Live Scoreboard
 * File: js/exam-ranks.js
 *************************************************************************/

import { escapeHtml } from './security-supabase.js';
import { EXAM_OPTIONS, getExamLabel, getPapersForExam, getPaperById } from './data.js';
import { t, pick } from './i18n.js';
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
  getMyReferralLink,
  showToast,
  openModal,
  closeModal,
  renderSkeletonView,
  renderAppFooter
} from './state-utils.js';

/*************************************************************************
 * 1. EXAM-FILTERED TRILINGUAL TIMED MODEL PAPERS LIST
 *************************************************************************/
export function renderExamsList() {
  const isPro = appState.user.plan === 'pro';
  const currentExam = EXAM_OPTIONS.includes(appState.user.targetExam)
    ? appState.user.targetExam
    : 'MSO 2026';
  const papers = getPapersForExam(currentExam);

  return `
    <div class="p-4 sm:p-5 space-y-4 animate-fade-up">
      <div>
        <h1 class="text-xl font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('exams_title'))}</h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">${escapeHtml(t('exams_sub'))}</p>
      </div>

      <!-- Fixed 9 Competitive Exams Selector (No Custom Option) -->
      <div class="surface-card rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <label for="exams-page-selector" class="text-xs font-extrabold text-amber-700 dark:text-gold-400 flex items-center gap-1.5 shrink-0">
          <span>🎯</span>
          <span>${escapeHtml(t('select_exam_label'))}</span>
        </label>
        <select id="exams-page-selector" onchange="updateUserTargetExam(this.value)"
          class="w-full sm:w-auto sm:min-w-[230px] bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-gold-400/40 focus:border-amber-500 rounded-xl px-3 py-2 text-xs sm:text-sm font-bold text-slate-900 dark:text-white focus:outline-none">
          ${EXAM_OPTIONS.map(ex => `<option value="${escapeHtml(ex)}" ${currentExam === ex ? 'selected' : ''}>${escapeHtml(getExamLabel(ex))}</option>`).join('')}
        </select>
      </div>

      <!-- Filtered Papers Grid (Only for Selected Exam) -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        ${papers.map(p => {
          // PRO users see ALL papers unlocked and marked FREE
          const locked = p.isPro && !isPro;
          const prevAttempt = appState.completedPapers.find(
            c => c.paperId === p.id || c.dbPaperId === p.dbPaperId
          );
          const locTitle = pick(p.title);
          const locNote = pick(p.note);
          const locUpdated = pick(p.updated);
          const safeTitleArg = escapeHtml(locTitle).replace(/'/g, "\\'");

          return `
            <article class="action-tile surface-card rounded-2xl p-4 flex flex-col justify-between ${locked ? 'opacity-85' : ''}">
              <div>
                <div class="flex items-center justify-between gap-2 mb-1.5">
                  <span class="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${locked
                    ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-400/40'
                    : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                  }">
                    ${locked ? escapeHtml(t('pro_badge')) : escapeHtml(t('free_badge'))}
                  </span>
                  <span class="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">${escapeHtml(getExamLabel(p.examType))}</span>
                </div>
                <h2 class="text-sm font-extrabold text-slate-900 dark:text-white">${escapeHtml(locTitle)}</h2>
                <p class="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">${escapeHtml(locNote)}</p>
                <div class="text-[10px] text-slate-500 dark:text-slate-400 mt-2">📅 ${escapeHtml(locUpdated)}</div>
              </div>

              <div class="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700/60">
                <div class="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 mb-3">
                  <span>📝 ${p.questions.length} ${escapeHtml(t('questions_label'))} • ⏱️ ${Math.round(p.durationSec / 60)} ${escapeHtml(t('mins_label'))}</span>
                  ${prevAttempt ? `<span class="text-emerald-600 dark:text-emerald-400 font-extrabold">${prevAttempt.pct}%</span>` : ''}
                </div>
                <button onclick="${locked ? `promptProUpgrade('${safeTitleArg}')` : `startExam('${escapeHtml(p.id)}')`}"
                  class="w-full py-2.5 rounded-xl text-xs font-extrabold transition ${locked
                    ? 'surface-subtle text-amber-800 dark:text-amber-300 border-amber-400/50'
                    : 'gold-gradient text-midnight-950 shadow-md hover:brightness-105 active:scale-[0.98]'
                  }">
                  ${locked
                    ? escapeHtml(t('unlock_pro_btn'))
                    : (prevAttempt ? escapeHtml(t('retake_exam_btn')) : escapeHtml(t('start_exam_btn')))}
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

function getUnansweredIndexes(exam) {
  const missing = [];
  if (!exam?.paper?.questions) return missing;
  exam.paper.questions.forEach((_, idx) => {
    if (exam.answers[idx] === undefined) missing.push(idx);
  });
  return missing;
}

export function startExam(paperId) {
  const paper = getPaperById(paperId, appState.user.targetExam);
  if (!paper) return;

  if (paper.isPro && appState.user.plan !== 'pro') {
    if (typeof window.promptProUpgrade === 'function') {
      window.promptProUpgrade(pick(paper.title));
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
      showToast(t('time_up_toast'), 'info');
      finalizeExamWithSkeleton();
    }
  }, 1000);

  appHooks.renderApp();
  window.scrollTo({ top: 0, behavior: 'auto' });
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
      <h3 class="text-base font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('exit_exam_title'))}</h3>
      <p class="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
        ${escapeHtml(t('exit_exam_sub'))}
      </p>
      <div class="flex gap-2.5 mt-5">
        <button onclick="closeModal()" class="flex-1 surface-subtle text-slate-700 dark:text-slate-200 text-xs font-bold py-3 rounded-xl">${escapeHtml(t('cancel'))}</button>
        <button onclick="exitExamConfirmed()" class="flex-1 bg-red-600 hover:bg-red-500 text-white text-xs font-extrabold py-3 rounded-xl">${escapeHtml(t('exit_btn'))}</button>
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
  showToast(t('exit_exam_toast'), 'info');
  appHooks.navigateTo('exams', false);
}

/**
 * Strictly blocks manual exam submission until EVERY question is answered.
 */
export function confirmSubmitExam() {
  const exam = uiState.activeExam;
  if (!exam || exam.submitted) return;

  const missing = getUnansweredIndexes(exam);

  if (missing.length > 0) {
    openModal(`
      <div class="p-6 text-center space-y-3.5">
        <div class="text-3xl">🚫</div>
        <h3 class="text-base font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('incomplete_title'))}</h3>
        <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          ${escapeHtml(t('incomplete_msg', { left: missing.length }))}
        </p>
        <div class="flex flex-wrap items-center justify-center gap-1.5 pt-1">
          ${missing.map(idx => `
            <button onclick="closeModal(); setExamQuestionIndex(${idx});"
              class="w-9 h-9 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-amber-500/20 dark:hover:bg-amber-500/35 border border-amber-400 text-amber-900 dark:text-amber-300 text-xs font-extrabold transition">
              ${idx + 1}
            </button>
          `).join('')}
        </div>
        <div class="flex gap-2.5 pt-2">
          <button onclick="closeModal()" class="flex-1 surface-subtle text-slate-700 dark:text-slate-200 text-xs font-bold py-3 rounded-xl">${escapeHtml(t('close'))}</button>
          <button onclick="closeModal(); setExamQuestionIndex(${missing[0]});" class="flex-1 gold-gradient text-midnight-950 text-xs font-extrabold py-3 rounded-xl shadow">
            ${escapeHtml(t('jump_unanswered'))}
          </button>
        </div>
      </div>
    `);
    return;
  }

  openModal(`
    <div class="p-6 text-center">
      <div class="text-3xl mb-2">✅</div>
      <h3 class="text-base font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('submit_confirm_title'))}</h3>
      <p class="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
        ${escapeHtml(t('submit_confirm_sub'))}
      </p>
      <div class="flex gap-2.5 mt-5">
        <button onclick="closeModal()" class="flex-1 surface-subtle text-slate-700 dark:text-slate-200 text-xs font-bold py-3 rounded-xl">${escapeHtml(t('cancel'))}</button>
        <button onclick="closeModal(); finalizeExamWithSkeleton();" class="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold py-3 rounded-xl">${escapeHtml(t('finish_exam_btn'))}</button>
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
    main.innerHTML = renderSkeletonView(t('loading_analyzing'));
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

  const [xpRes, attemptRes] = await Promise.all([
    syncProfileSafeUpdate({ xp_points: nextXp }),
    saveExamAttemptToDb({
      paperId: paper.id,
      dbPaperId: paper.dbPaperId || 'paper_01',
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
      dbPaperId: paper.dbPaperId || 'paper_01',
      title: paper.title,
      score: correct,
      total,
      pct,
      avgSpeed,
      date: new Date().toLocaleDateString('en-LK')
    });
    showToast(t('exam_saved_toast'), 'success', 3200);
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

/**
 * Full-Fit Trilingual Exam Room (Zero Extra Bottom Scroll Space)
 */
export function renderExamRoom() {
  const exam = uiState.activeExam;
  if (!exam) return renderExamsList();
  if (exam.submitted) return renderExamResult();

  const { paper, currentIndex, answers, marked, remainingSec } = exam;
  const q = paper.questions[currentIndex];
  const total = paper.questions.length;
  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === total;

  return `
    <div class="flex-1 flex flex-col justify-between">
      <div>
        <!-- Compact Top Exam Bar -->
        <div class="bg-slate-100 dark:bg-midnight-950 border-b border-slate-200 dark:border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <h1 class="text-xs sm:text-sm font-extrabold text-amber-700 dark:text-gold-400 truncate">${escapeHtml(pick(paper.title))}</h1>
            <div class="text-[11px] text-slate-500 dark:text-slate-400">
              ${currentIndex + 1} / ${total} • ${escapeHtml(t('answered_label'))}: <strong>${answeredCount}/${total}</strong>
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <div class="bg-white dark:bg-midnight-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-1 flex items-center gap-1">
              <span class="text-xs">⏱️</span>
              <span id="exam-timer-display" class="text-xs sm:text-sm font-extrabold font-mono ${remainingSec <= 120 ? 'text-red-500 animate-pulse' : 'text-slate-900 dark:text-white'}">${formatTime(remainingSec)}</span>
            </div>
            <button onclick="confirmExitExam()" class="bg-red-100 hover:bg-red-200 dark:bg-red-950/70 border border-red-300 dark:border-red-500/40 text-red-700 dark:text-red-300 text-[11px] font-bold px-2.5 py-1.5 rounded-xl">
              ${escapeHtml(t('exit_btn'))}
            </button>
            <button onclick="confirmSubmitExam()"
              class="text-[11px] font-bold px-2.5 py-1.5 rounded-xl transition ${allAnswered
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-slate-200 dark:bg-midnight-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700'
              }">
              ${escapeHtml(t('submit_btn'))}
            </button>
          </div>
        </div>

        <!-- Progress Strip -->
        <div class="w-full h-1.5 bg-slate-200 dark:bg-midnight-950">
          <div class="h-full gold-gradient transition-all duration-300" style="width: ${Math.round((answeredCount / total) * 100)}%"></div>
        </div>

        <!-- Question Body -->
        <div class="p-3.5 sm:p-4 space-y-3">
          <div class="flex flex-wrap gap-1.5">
            ${paper.questions.map((_, idx) => {
              let cls = 'bg-white dark:bg-midnight-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700';
              if (answers[idx] !== undefined) cls = 'bg-emerald-100 dark:bg-emerald-600/30 text-emerald-800 dark:text-emerald-300 border-emerald-400 dark:border-emerald-500/60';
              if (marked[idx]) cls = 'bg-amber-100 dark:bg-amber-500/30 text-amber-800 dark:text-amber-300 border-amber-400';
              if (idx === currentIndex) cls += ' ring-2 ring-amber-500 dark:ring-gold-400 font-extrabold';
              return `<button onclick="setExamQuestionIndex(${idx})" class="w-8 h-8 rounded-lg border text-xs font-bold transition ${cls}">${idx + 1}</button>`;
            }).join('')}
          </div>

          <div class="surface-card rounded-2xl p-4">
            <div class="flex items-center justify-between gap-2 mb-2">
              <span class="text-[10px] font-extrabold text-amber-800 dark:text-gold-400 bg-amber-100 dark:bg-gold-400/15 px-2.5 py-0.5 rounded-full">${escapeHtml(pick(q.topic))}</span>
              <button onclick="toggleMarkReview()" class="text-[11px] font-bold px-2.5 py-1 rounded-lg border transition ${marked[currentIndex] ? 'bg-amber-100 dark:bg-amber-500/20 border-amber-400 text-amber-800 dark:text-amber-300' : 'surface-subtle text-slate-500 dark:text-slate-400'}">
                ${marked[currentIndex] ? escapeHtml(t('marked_review')) : escapeHtml(t('mark_review'))}
              </button>
            </div>
            <p class="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed">${escapeHtml(pick(q.q))}</p>
          </div>

          <div class="space-y-2">
            ${q.options.map((opt, oIdx) => {
              const isSelected = answers[currentIndex] === oIdx;
              return `
                <button onclick="selectExamOption(${oIdx})"
                  class="w-full text-left rounded-2xl p-3 border transition flex items-center gap-3 ${isSelected
                    ? 'bg-amber-50 dark:bg-gold-400/20 border-amber-500 dark:border-gold-400 text-slate-900 dark:text-white font-bold shadow-sm'
                    : 'surface-card text-slate-800 dark:text-slate-200 hover:border-amber-400'
                  }">
                  <span class="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 ${isSelected ? 'gold-gradient text-midnight-950' : 'bg-slate-100 dark:bg-midnight-950 text-amber-700 dark:text-gold-400'}">${['A', 'B', 'C', 'D'][oIdx]}</span>
                  <span class="text-sm">${escapeHtml(pick(opt))}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>

      <!-- Docked Bottom Controls (Zero Extra Scroll Space Below) -->
      <div class="sticky bottom-0 bg-white/95 dark:bg-midnight-950/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-3.5 py-3 flex items-center justify-between gap-2.5">
        <button ${currentIndex === 0 ? 'disabled' : ''} onclick="prevExamQuestion()"
          class="flex-1 py-2.5 rounded-xl surface-subtle text-xs font-extrabold text-slate-800 dark:text-white disabled:opacity-40">
          ${escapeHtml(t('prev_q'))}
        </button>
        ${currentIndex < total - 1 ? `
          <button onclick="nextExamQuestion()" class="flex-1 py-2.5 rounded-xl gold-gradient text-midnight-950 text-xs font-extrabold shadow">
            ${escapeHtml(t('next_q'))}
          </button>
        ` : `
          <button onclick="confirmSubmitExam()"
            class="flex-1 py-2.5 rounded-xl text-xs font-extrabold shadow transition ${allAnswered
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
              : 'bg-amber-500/90 hover:bg-amber-500 text-midnight-950'
            }">
            ${allAnswered
              ? escapeHtml(t('finish_exam_btn'))
              : `${escapeHtml(t('finish_exam_btn'))} (${answeredCount}/${total})`}
          </button>
        `}
      </div>
    </div>
  `;
}

/*************************************************************************
 * 3. TRILINGUAL EXAM RESULT ANALYTICS + WHATSAPP SHARE + BUG REPORT
 *************************************************************************/
function renderExamResult() {
  const { paper, answers, result, savedToDb } = uiState.activeExam;
  const lvl = getLevelInfo(appState.user.xp);
  const passed = result.pct >= 60;
  const speedGood = result.avgSpeed <= 55;
  const dashOffset = 283 - (283 * result.pct) / 100;
  const locTitle = pick(paper.title);

  const waShareMsg = t('share_score_text', {
    paper: locTitle,
    pct: result.pct,
    score: result.correct,
    total: result.total,
    link: getMyReferralLink()
  });
  const waShareUrl = `https://wa.me/?text=${encodeURIComponent(waShareMsg)}`;

  return `
    <div class="p-4 sm:p-5 space-y-4 animate-fade-up pb-6">
      <section class="surface-card rounded-3xl p-5 text-center gold-glow">
        <div class="flex items-center justify-between mb-2 no-print">
          <span class="text-xs font-extrabold ${passed ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/60' : 'text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60'} px-3 py-1 rounded-full">
            ${passed ? escapeHtml(t('result_pass')) : escapeHtml(t('result_retry'))}
          </span>
          <button onclick="window.print()" class="surface-subtle hover:border-amber-400 text-xs font-bold text-slate-700 dark:text-gold-400 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
            <span>🖨️</span><span>${escapeHtml(t('print_btn'))}</span>
          </button>
        </div>

        <h1 class="text-lg font-extrabold text-slate-900 dark:text-white mt-1">${escapeHtml(locTitle)}</h1>

        <div class="relative w-32 h-32 mx-auto my-4">
          <svg class="w-full h-full -rotate-90" viewBox="0 0 100 100" role="img" aria-label="Score ${result.pct}%">
            <circle cx="50" cy="50" r="45" stroke="currentColor" class="text-slate-200 dark:text-midnight-700" stroke-width="8" fill="none"/>
            <circle cx="50" cy="50" r="45" stroke="${passed ? '#10B981' : '#F5C542'}" stroke-width="8" fill="none"
              stroke-dasharray="283" stroke-dashoffset="${dashOffset}" stroke-linecap="round"/>
          </svg>
          <div class="absolute inset-0 flex flex-col items-center justify-center">
            <span class="text-2xl font-extrabold text-slate-900 dark:text-white">${result.pct}%</span>
            <span class="text-[10px] text-slate-500 dark:text-slate-400">${result.correct}/${result.total}</span>
          </div>
        </div>

        <div class="inline-flex items-center gap-2 bg-amber-100 dark:bg-gold-400/15 border border-amber-300 dark:border-gold-400/40 rounded-full px-4 py-1 text-xs font-extrabold text-amber-800 dark:text-gold-300">
          <span>⚡ +${result.xpEarned} XP</span><span>•</span><span>Level ${lvl.level} (${lvl.title})</span>
        </div>

        ${!savedToDb ? `
          <div class="mt-2.5 text-[11px] font-semibold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-500/40 rounded-xl px-3 py-1.5">
            ${escapeHtml(t('db_save_warn'))}
          </div>
        ` : ''}

        <div class="grid grid-cols-3 gap-2 mt-4">
          <div class="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/30 rounded-xl p-2.5">
            <div class="text-base font-extrabold text-emerald-700 dark:text-emerald-400">${result.correct}</div>
            <div class="text-[10px] text-slate-600 dark:text-slate-300">${escapeHtml(t('correct_lbl'))}</div>
          </div>
          <div class="bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-500/30 rounded-xl p-2.5">
            <div class="text-base font-extrabold text-red-700 dark:text-red-400">${result.wrong}</div>
            <div class="text-[10px] text-slate-600 dark:text-slate-300">${escapeHtml(t('wrong_lbl'))}</div>
          </div>
          <div class="surface-subtle rounded-xl p-2.5">
            <div class="text-base font-extrabold text-slate-700 dark:text-slate-300">${result.skipped}</div>
            <div class="text-[10px] text-slate-500 dark:text-slate-400">${escapeHtml(t('skipped_lbl'))}</div>
          </div>
        </div>

        <!-- Viral WhatsApp Score + Referral Auto-Share -->
        <a href="${waShareUrl}" target="_blank" rel="noopener noreferrer"
          class="no-print mt-4 block w-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold py-3 px-4 rounded-xl shadow transition">
          ${escapeHtml(t('share_score_wa'))}
        </a>
      </section>

      <section class="surface-subtle rounded-2xl p-4">
        <h2 class="text-sm font-extrabold text-slate-900 dark:text-white mb-2">${escapeHtml(t('speed_analysis'))}</h2>
        <div class="flex items-center justify-between text-xs mb-1.5">
          <span class="text-slate-700 dark:text-slate-300"><strong class="${speedGood ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}">${result.avgSpeed}s / Q</strong></span>
          <span class="text-slate-500 dark:text-slate-400">${escapeHtml(t('target_speed'))}</span>
        </div>
        <div class="w-full h-2.5 bg-slate-200 dark:bg-midnight-950 rounded-full overflow-hidden mb-2.5">
          <div class="h-full ${speedGood ? 'bg-emerald-500' : 'bg-amber-500'} rounded-full" style="width: ${Math.min(100, Math.round((result.avgSpeed / 90) * 100))}%"></div>
        </div>
        <p class="text-xs leading-relaxed ${speedGood ? 'text-emerald-800 dark:text-emerald-200' : 'text-amber-800 dark:text-amber-200'}">
          ${speedGood ? escapeHtml(t('speed_good_msg')) : escapeHtml(t('speed_slow_msg'))}
        </p>
        ${result.wrong > 0 ? `
          <div class="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-red-800 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-500/30 rounded-xl p-2.5">
            <span>${escapeHtml(t('wrong_saved_msg', { count: result.wrong }))}</span>
            <button onclick="openMistakeBankModal(1)" class="no-print underline font-extrabold shrink-0">${escapeHtml(t('view_btn'))}</button>
          </div>
        ` : ''}
      </section>

      <section class="space-y-2.5">
        <h2 class="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">${escapeHtml(t('review_heading'))}</h2>
        ${paper.questions.map((q, idx) => {
          const chosen = answers[idx];
          const isCorrect = chosen === q.correct;
          return `
            <details open class="surface-subtle rounded-2xl p-3.5">
              <summary class="cursor-pointer flex items-start justify-between gap-2 text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                <span>${idx + 1}. ${escapeHtml(pick(q.q))}</span>
                <span class="shrink-0">${chosen === undefined ? '⚪' : (isCorrect ? '✅' : '❌')}</span>
              </summary>
              <div class="mt-2.5 pt-2.5 border-t border-slate-200 dark:border-slate-700/70 space-y-1 text-xs">
                <div><span class="text-slate-500 dark:text-slate-400">${escapeHtml(t('your_ans'))}:</span> <strong class="${isCorrect ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}">${chosen !== undefined ? escapeHtml(pick(q.options[chosen])) : escapeHtml(t('not_answered'))}</strong></div>
                <div><span class="text-slate-500 dark:text-slate-400">${escapeHtml(t('correct_ans'))}:</span> <strong class="text-emerald-600 dark:text-emerald-400">${escapeHtml(pick(q.options[q.correct]))}</strong></div>
                <div class="bg-sky-50 dark:bg-midnight-950/80 p-2.5 rounded-xl text-slate-800 dark:text-sky-100 mt-1.5">
                  <strong class="text-amber-700 dark:text-gold-400">${escapeHtml(t('shortcut_label'))}</strong> ${escapeHtml(pick(q.explanation))}
                </div>
                <div class="pt-1 text-right no-print">
                  <button onclick="reportQuestionIssue('${escapeHtml(q.id)}')" class="text-[10px] font-semibold text-slate-400 hover:text-red-500 transition">
                    ${escapeHtml(t('report_q_btn'))}
                  </button>
                </div>
              </div>
            </details>
          `;
        }).join('')}
      </section>

      <div class="grid grid-cols-2 gap-3 pt-2 no-print">
        <button onclick="exitExamResultTo('ranks')" class="py-3 rounded-xl surface-card text-amber-700 dark:text-gold-400 text-xs font-extrabold">🏆 ${escapeHtml(t('nav_ranks'))}</button>
        <button onclick="exitExamResultTo('dashboard')" class="py-3 rounded-xl gold-gradient text-midnight-950 text-xs font-extrabold">${escapeHtml(t('nav_home'))}</button>
      </div>
    </div>
  `;
}

/*************************************************************************
 * 4. LIVE PAGINATED TRILINGUAL WEEKLY SCOREBOARD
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
  showToast(t('ranks_updated'), 'info', 1800);
}

export function renderScoreboard() {
  const filters = ['සියලුම', ...EXAM_OPTIONS];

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
          <h1 class="text-xl font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('ranks_title'))}</h1>
          <p class="text-[11px] text-slate-500 dark:text-slate-400">${escapeHtml(t('ranks_sub'))}</p>
        </div>
        <button onclick="refreshLeaderboard()"
          class="surface-subtle hover:border-amber-400 rounded-xl px-3 py-1.5 text-[11px] font-bold text-amber-700 dark:text-gold-400 shrink-0">
          ${escapeHtml(t('refresh_btn'))}
        </button>
      </div>

      <div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        ${filters.map(f => {
          const safeArg = f.replace(/'/g, "\\'");
          const display = f === 'සියලුම' ? t('all_filter') : getExamLabel(f);
          return `
            <button onclick="setRankFilter('${safeArg}')"
              class="px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 border transition ${uiState.rankFilter === f ? 'gold-gradient text-midnight-950 border-gold-400' : 'surface-subtle text-slate-600 dark:text-slate-300'}">
              ${escapeHtml(display)}
            </button>
          `;
        }).join('')}
      </div>

      ${top3.length >= 3 && uiState.rankPage === 1 ? `
        <div class="grid grid-cols-3 gap-2 items-end pt-3 pb-1">
          <div class="surface-subtle rounded-2xl p-2.5 text-center">
            <div class="text-xl">🥈</div>
            <div class="text-xs font-bold text-slate-900 dark:text-white truncate mt-1">${escapeHtml(top3[1].nickname)}</div>
            <div class="text-[10px] text-slate-500 dark:text-slate-400 truncate">${escapeHtml(getExamLabel(top3[1].exam))}</div>
            <div class="text-xs font-extrabold text-slate-700 dark:text-slate-200 mt-1">${top3[1].xp} XP</div>
          </div>
          <div class="surface-card rounded-2xl p-3 text-center border-amber-400 dark:border-gold-400 gold-glow -mt-3">
            <div class="text-2xl">👑</div>
            <div class="text-xs font-extrabold text-amber-700 dark:text-gold-400 truncate mt-1">${escapeHtml(top3[0].nickname)}</div>
            <div class="text-[10px] text-slate-600 dark:text-slate-300 truncate">${escapeHtml(getExamLabel(top3[0].exam))}</div>
            <div class="text-sm font-extrabold text-slate-900 dark:text-white mt-1">${top3[0].xp} XP</div>
          </div>
          <div class="surface-subtle rounded-2xl p-2.5 text-center">
            <div class="text-xl">🥉</div>
            <div class="text-xs font-bold text-slate-900 dark:text-white truncate mt-1">${escapeHtml(top3[2].nickname)}</div>
            <div class="text-[10px] text-slate-500 dark:text-slate-400 truncate">${escapeHtml(getExamLabel(top3[2].exam))}</div>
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
                  <div class="text-[10px] text-slate-500 dark:text-slate-400 truncate">${escapeHtml(getExamLabel(u.exam))} • Lvl ${uLvl.level} ${u.accuracy > 0 ? `• ${u.accuracy}% ${escapeHtml(t('accuracy_short'))}` : ''}</div>
                </div>
              </div>
              <div class="text-xs font-extrabold text-slate-900 dark:text-white bg-white dark:bg-midnight-950/80 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0">${u.xp} XP</div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="flex items-center justify-between pt-2 text-xs">
        <button ${uiState.rankPage <= 1 ? 'disabled' : ''} onclick="changeRankPage(-1)"
          class="px-3.5 py-2 rounded-xl surface-subtle font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40">${escapeHtml(t('prev_page'))}</button>
        <span class="font-semibold text-slate-500 dark:text-slate-400">${escapeHtml(t('page_label'))} ${uiState.rankPage} / ${totalPages}</span>
        <button ${uiState.rankPage >= totalPages ? 'disabled' : ''} onclick="changeRankPage(1)"
          class="px-3.5 py-2 rounded-xl surface-subtle font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40">${escapeHtml(t('next_page'))}</button>
      </div>

      ${renderAppFooter()}
    </div>
  `;
}