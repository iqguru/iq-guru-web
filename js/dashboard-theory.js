/*************************************************************************
 * IQ Guru (IQ ගුරු) — Eye-Catching Hero Dashboard, Progress Modal,
 *                     Custom Exam Profile, Mistake Bank & Theory Arena
 * File: js/dashboard-theory.js
 *************************************************************************/

import { escapeHtml } from './security-supabase.js';
import { EXAM_OPTIONS, IQ_TOPICS, DAILY_SPRINT_QUESTIONS, getPapersForExam } from './data.js';
import { t } from './i18n.js';
import {
  appState,
  uiState,
  appHooks,
  syncProfileSafeUpdate,
  addMistake,
  saveLocalMistakes,
  getLevelInfo,
  getAggregatedStats,
  getUserRank,
  renderProExpiryBanner,
  showToast,
  openModal,
  closeModal,
  renderAppFooter
} from './state-utils.js';

let searchDebounceTimer = null;
let dailyIndex = 0;
let dailyScore = 0;

/*************************************************************************
 * 1. EYE-CATCHING DECLUTTERED DASHBOARD
 *************************************************************************/
export function renderDashboard() {
  const lvl = getLevelInfo(appState.user.xp);
  const rank = getUserRank();
  const examPapers = getPapersForExam(appState.user.targetExam);
  const quickPaper = examPapers[0];
  const quickPaperId = quickPaper ? quickPaper.id : 'paper_01';

  const planBadge = appState.user.plan === 'pro'
    ? `<span class="bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] font-extrabold px-2.5 py-1 rounded-full">${escapeHtml(t('pro_active'))}</span>`
    : appState.user.plan === 'pending'
    ? `<span class="bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10px] font-extrabold px-2.5 py-1 rounded-full">${escapeHtml(t('slip_pending'))}</span>`
    : `<span class="bg-white/10 border border-white/20 text-slate-200 text-[10px] font-extrabold px-2.5 py-1 rounded-full">${escapeHtml(t('free_account'))}</span>`;

  return `
    <div class="p-4 sm:p-5 space-y-4 animate-fade-up">
      <!-- PRO Expiry Reminder Banner (Visible <= 7 days before expiry) -->
      ${renderProExpiryBanner()}

      <!-- Atmospheric Hero Welcome & Level Card -->
      <section class="hero-banner rounded-3xl p-5 text-white">
        <div class="relative z-10 space-y-4">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <p class="text-[11px] font-medium text-slate-300">${escapeHtml(t('welcome'))} 👋</p>
              <h1 class="text-xl sm:text-2xl font-extrabold tracking-tight text-white truncate">${escapeHtml(appState.user.nickname)}</h1>
              <button onclick="openEditProfileModal()" class="mt-2 inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/15 border border-gold-400/40 rounded-full px-3 py-1 text-[11px] font-bold text-gold-300 transition">
                <span>🎯 ${escapeHtml(appState.user.targetExam)}</span>
                <span class="opacity-80 text-[10px]">✎</span>
              </button>
            </div>
            <div class="text-right flex flex-col items-end gap-1.5 shrink-0">
              ${planBadge}
              <div class="inline-flex items-center gap-1 bg-orange-500/20 border border-orange-400/35 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-orange-200">
                <span>🔥</span><span>${appState.user.streak} ${escapeHtml(t('streak_days'))}</span>
              </div>
            </div>
          </div>

          <!-- Compact Integrated Level Progress -->
          <div class="bg-black/25 backdrop-blur-sm border border-white/10 rounded-2xl p-3.5">
            <div class="flex items-center justify-between gap-2 mb-2">
              <div>
                <span class="text-[10px] uppercase tracking-wider text-slate-300 font-semibold">${escapeHtml(t('current_level'))}</span>
                <div class="text-sm sm:text-base font-extrabold text-gold-300">Level ${lvl.level} • ${lvl.title}</div>
              </div>
              <div class="text-right">
                <div class="text-base font-extrabold text-gold-400">${appState.user.xp} <span class="text-[11px] text-slate-300">XP</span></div>
                <div class="text-[10px] text-slate-400">${escapeHtml(t('next_level'))}: ${lvl.nextXp} XP</div>
              </div>
            </div>
            <div class="w-full h-2 bg-white/15 rounded-full overflow-hidden">
              <div class="h-full gold-gradient rounded-full transition-all duration-500" style="width: ${lvl.pct}%"></div>
            </div>
          </div>
        </div>
      </section>

      <!-- Highlighted Primary CTA: Exam-Specific Quick Start -->
      <button onclick="startExam('${escapeHtml(quickPaperId)}')" class="cta-shimmer action-tile w-full text-left gold-gradient rounded-2xl p-4 shadow-lg flex items-center justify-between gap-3">
        <div class="min-w-0">
          <span class="inline-block bg-midnight-950/90 text-gold-400 text-[10px] font-extrabold px-2 py-0.5 rounded-md mb-1">
            ${escapeHtml(t('diag_badge'))} • ${escapeHtml(appState.user.targetExam)}
          </span>
          <div class="text-sm sm:text-base font-extrabold text-midnight-950 leading-snug">${escapeHtml(t('start_diag_title'))}</div>
          <div class="text-[11px] text-midnight-900 font-semibold mt-0.5">${escapeHtml(t('start_diag_sub'))}</div>
        </div>
        <div class="w-10 h-10 rounded-full bg-midnight-950 text-gold-400 flex items-center justify-center font-extrabold text-lg shrink-0 shadow">▶</div>
      </button>

      <!-- Clean 4-Tile Practice Hub -->
      <section class="space-y-2.5">
        <div class="flex items-center justify-between">
          <h2 class="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">${escapeHtml(t('quick_actions'))}</h2>
          <button onclick="openProgressModal()" class="text-[11px] font-bold text-amber-700 dark:text-gold-400 hover:underline flex items-center gap-1">
            <span>${escapeHtml(t('view_progress_btn'))}</span>
            <span>→</span>
          </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button onclick="navigateTo('theory')" class="action-tile text-left surface-card hover:border-amber-400 dark:hover:border-gold-400/50 rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-gold-400/15 border border-amber-300 dark:border-gold-400/30 flex items-center justify-center text-xl shrink-0">📖</div>
              <div class="min-w-0">
                <h3 class="text-sm font-bold text-slate-900 dark:text-white truncate">${escapeHtml(t('theory_card_title'))}</h3>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${escapeHtml(t('theory_card_sub'))}</p>
              </div>
            </div>
            <span class="text-slate-400 text-lg shrink-0">›</span>
          </button>

          <button onclick="openMistakeBankModal(1)" class="action-tile text-left surface-card hover:border-red-400 rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-11 h-11 rounded-2xl bg-red-100 dark:bg-red-500/15 border border-red-300 dark:border-red-400/30 flex items-center justify-center text-xl shrink-0">🧠</div>
              <div class="min-w-0">
                <h3 class="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span class="truncate">${escapeHtml(t('mistake_card_title'))}</span>
                  <span class="text-[10px] font-extrabold ${appState.mistakeBank.length > 0 ? 'bg-red-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'} px-2 py-0.5 rounded-full shrink-0">${appState.mistakeBank.length}</span>
                </h3>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${escapeHtml(t('mistake_card_sub'))}</p>
              </div>
            </div>
            <span class="text-slate-400 text-lg shrink-0">›</span>
          </button>

          <button onclick="openDailyChallengeModal()" class="action-tile text-left surface-card hover:border-sky-400 rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-11 h-11 rounded-2xl bg-sky-100 dark:bg-sky-500/20 border border-sky-300 dark:border-sky-400/30 flex items-center justify-center text-xl shrink-0">⚡</div>
              <div class="min-w-0">
                <h3 class="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <span class="truncate">${escapeHtml(t('daily_card_title'))}</span>
                  ${appState.user.dailyChallengeDone
                    ? `<span class="text-[10px] bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded-full shrink-0">✓</span>`
                    : `<span class="text-[10px] bg-amber-100 dark:bg-gold-400/20 text-amber-700 dark:text-gold-300 px-1.5 py-0.5 rounded-full shrink-0">+50 XP</span>`}
                </h3>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${escapeHtml(t('daily_card_sub'))}</p>
              </div>
            </div>
            <span class="text-slate-400 text-lg shrink-0">›</span>
          </button>

          <button onclick="navigateTo('ranks')" class="action-tile text-left surface-card hover:border-emerald-400 rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-11 h-11 rounded-2xl bg-emerald-100 dark:bg-emerald-500/15 border border-emerald-300 dark:border-emerald-400/30 flex items-center justify-center text-xl shrink-0">🏆</div>
              <div class="min-w-0">
                <h3 class="text-sm font-bold text-slate-900 dark:text-white truncate">${escapeHtml(t('rank_card_title'))}</h3>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${escapeHtml(t('rank_card_sub'))}: #${rank}</p>
              </div>
            </div>
            <span class="text-slate-400 text-lg shrink-0">›</span>
          </button>
        </div>
      </section>

      ${renderAppFooter()}
    </div>
  `;
}

/*************************************************************************
 * 2. SEPARATED PROGRESS & DETAILS MODAL (DECLUTTERS HOME PAGE)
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
          <div class="text-slate-500 dark:text-slate-400">🎯 ${escapeHtml(appState.user.targetExam)} • ${escapeHtml(appState.user.planLabel)}</div>
        </div>

        ${recent.length > 0 ? `
          <div class="space-y-2">
            <div class="text-xs font-extrabold text-slate-500 dark:text-slate-400">මෑතකදී සම්පූර්ණ කළ පත්‍ර</div>
            ${recent.map(r => `
              <div class="surface-subtle rounded-xl px-3 py-2 flex items-center justify-between text-xs gap-2">
                <div class="min-w-0">
                  <div class="font-bold text-slate-900 dark:text-white truncate">${escapeHtml(r.title)}</div>
                  <div class="text-[10px] text-slate-500 dark:text-slate-400">${escapeHtml(r.date)} • ${r.avgSpeed}s/q</div>
                </div>
                <span class="font-extrabold text-emerald-600 dark:text-emerald-400 shrink-0">${r.pct}%</span>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <button onclick="openFaqModal()" class="w-full surface-subtle hover:border-amber-400 text-xs font-bold text-amber-700 dark:text-gold-400 py-2.5 rounded-xl transition">
          ${escapeHtml(t('faq_modal_btn'))} →
        </button>
      </div>

      <button onclick="closeModal()" class="w-full gold-gradient text-midnight-950 font-extrabold text-xs py-2.5 rounded-xl shrink-0">
        ${escapeHtml(t('close'))}
      </button>
    </div>
  `);
}

/*************************************************************************
 * 3. PROFILE & UNIVERSAL EXAM EDIT MODAL (VERIFIED DB PERSISTENCE)
 *************************************************************************/
export function openEditProfileModal() {
  const currentExam = appState.user.targetExam || 'MSO 2026';
  const isCustomCurrent = !EXAM_OPTIONS.includes(currentExam);

  openModal(`
    <div class="p-5 space-y-3.5">
      <div class="flex items-center justify-between">
        <h3 class="text-base font-extrabold text-slate-900 dark:text-white">ගිණුම් විස්තර & විභාගය</h3>
        <button onclick="closeModal()" aria-label="${escapeHtml(t('close'))}" class="text-slate-400 hover:text-slate-900 dark:hover:text-white text-xl">✕</button>
      </div>
      <div>
        <label for="edit-nick" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">${escapeHtml(t('nickname_label'))}</label>
        <input id="edit-nick" type="text" maxlength="32" value="${escapeHtml(appState.user.nickname)}"
          class="w-full bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none" />
      </div>
      <div>
        <label for="edit-phone" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">WhatsApp / දුරකථන අංකය</label>
        <input id="edit-phone" type="tel" maxlength="15" value="${escapeHtml(appState.user.phone)}" placeholder="07X XXX XXXX"
          class="w-full bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none" />
      </div>
      <div>
        <label for="edit-exam" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">${escapeHtml(t('exam_label'))}</label>
        <select id="edit-exam" onchange="handleProfileExamSelectChange(this.value)"
          class="w-full bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none">
          ${isCustomCurrent ? `<option value="${escapeHtml(currentExam)}" selected>${escapeHtml(currentExam)}</option>` : ''}
          ${EXAM_OPTIONS.map(ex => `<option value="${escapeHtml(ex)}" ${currentExam === ex ? 'selected' : ''}>${escapeHtml(ex)}</option>`).join('')}
          <option value="__CUSTOM__">${escapeHtml(t('custom_exam_opt'))}</option>
        </select>
      </div>
      <div id="edit-custom-exam-wrap" class="hidden">
        <input id="edit-custom-exam" type="text" maxlength="48" placeholder="උදා: ග්‍රාම නිලධාරී 2026 / Customs"
          class="w-full bg-slate-50 dark:bg-midnight-950 border border-amber-400 dark:border-gold-400/60 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none" />
      </div>
      <button id="save-profile-btn" onclick="saveProfileEdits()" class="w-full gold-gradient text-midnight-950 font-extrabold text-sm py-3 rounded-xl shadow disabled:opacity-50">
        ${escapeHtml(t('save'))}
      </button>
    </div>
  `);
}

export function handleProfileExamSelectChange(val) {
  const wrap = document.getElementById('edit-custom-exam-wrap');
  const input = document.getElementById('edit-custom-exam');
  if (!wrap || !input) return;

  if (val === '__CUSTOM__') {
    wrap.classList.remove('hidden');
    input.focus();
  } else {
    wrap.classList.add('hidden');
    input.value = '';
  }
}

export async function saveProfileEdits() {
  const btn = document.getElementById('save-profile-btn');
  const nick = ((document.getElementById('edit-nick')?.value || '').trim() || appState.user.nickname).slice(0, 32);
  const phone = (document.getElementById('edit-phone')?.value || '').replace(/[^0-9+\s-]/g, '').trim().slice(0, 15);
  const examSelect = document.getElementById('edit-exam')?.value;

  let exam = appState.user.targetExam;
  if (examSelect === '__CUSTOM__') {
    const custom = (document.getElementById('edit-custom-exam')?.value || '').trim().slice(0, 48);
    if (!custom) {
      showToast('කරුණාකර ඔබගේ විභාගයේ නම ඇතුළත් කරන්න.', 'error');
      return;
    }
    exam = custom;
  } else if (examSelect) {
    exam = examSelect.trim().slice(0, 48);
  }

  if (btn) {
    btn.disabled = true;
    btn.textContent = '...';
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
  showToast('ඔබගේ ගිණුම් විස්තර ස්ථිරවම සුරැකුණා! ✓', 'success');
  appHooks.renderApp();
}

/*************************************************************************
 * 4. DAILY CHALLENGE & SMART MISTAKE BANK
 *************************************************************************/
export function openDailyChallengeModal() {
  dailyIndex = 0;
  dailyScore = 0;
  renderDailyStep();
}

function renderDailyStep() {
  const q = DAILY_SPRINT_QUESTIONS[dailyIndex];
  openModal(`
    <div class="p-5">
      <div class="flex items-center justify-between mb-3">
        <span class="text-xs font-extrabold text-amber-700 dark:text-gold-400">⚡ ${escapeHtml(t('daily_card_title'))} (${dailyIndex + 1}/${DAILY_SPRINT_QUESTIONS.length})</span>
        <button onclick="closeModal()" aria-label="${escapeHtml(t('close'))}" class="text-slate-400 hover:text-slate-900 dark:hover:text-white">✕</button>
      </div>
      <p class="text-sm font-bold text-slate-900 dark:text-white leading-relaxed mb-4">${escapeHtml(q.q)}</p>
      <div class="space-y-2.5">
        ${q.options.map((opt, idx) => `
          <button onclick="answerDaily(${idx})" class="w-full text-left surface-subtle hover:border-amber-500 dark:hover:border-gold-400 rounded-xl px-4 py-3 text-sm text-slate-800 dark:text-slate-100 transition">
            <span class="font-extrabold text-amber-700 dark:text-gold-400 mr-2">${['A', 'B', 'C', 'D'][idx]}.</span> ${escapeHtml(opt)}
          </button>
        `).join('')}
      </div>
    </div>
  `);
}

export async function answerDaily(selectedIdx) {
  const q = DAILY_SPRINT_QUESTIONS[dailyIndex];
  if (!q) return;

  if (selectedIdx === q.correct) dailyScore++;
  else addMistake(q);

  dailyIndex++;
  if (dailyIndex < DAILY_SPRINT_QUESTIONS.length) {
    renderDailyStep();
    return;
  }

  const bonusXp = appState.user.dailyChallengeDone ? 15 : 50;
  const nextXp = appState.user.xp + bonusXp;
  const res = await syncProfileSafeUpdate({ xp_points: nextXp });

  if (res.ok) {
    appState.user.xp = nextXp;
    appState.user.dailyChallengeDone = true;
    if (appState.user.id) {
      try {
        localStorage.setItem(`iq_daily_${appState.user.id}_${new Date().toDateString()}`, '1');
      } catch (e) {}
    }
    appHooks.updateHeaderUI();
  }

  openModal(`
    <div class="p-6 text-center">
      <div class="text-4xl mb-2">🎉</div>
      <h3 class="text-lg font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('daily_card_title'))} ✓</h3>
      <p class="text-sm text-slate-600 dark:text-slate-300 mt-1">${dailyScore} / ${DAILY_SPRINT_QUESTIONS.length}</p>
      <div class="inline-block bg-amber-100 dark:bg-gold-400/20 border border-amber-400 text-amber-800 dark:text-gold-300 font-extrabold text-sm px-4 py-1.5 rounded-full mt-3">
        ${res.ok ? `+${bonusXp} XP!` : 'XP Save Error'}
      </div>
      <button onclick="closeModal(); renderApp();" class="w-full mt-5 gold-gradient text-midnight-950 font-extrabold text-sm py-3 rounded-xl">${escapeHtml(t('nav_home'))}</button>
    </div>
  `);
}

export function openMistakeBankModal(page = 1) {
  uiState.mistakePage = page;
  const total = appState.mistakeBank.length;

  if (total === 0) {
    openModal(`
      <div class="p-6 text-center">
        <div class="text-4xl mb-2">🌟</div>
        <h3 class="text-base font-extrabold text-slate-900 dark:text-white">වැරදුණු ප්‍රශ්න කිසිවක් නැත!</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1.5">ඔබ Model Papers හෝ Practice කරන විට වැරදෙන ප්‍රශ්න ස්වයංක්‍රීයව මෙහි සුරැකේ.</p>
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
          <p class="text-[11px] text-slate-500 dark:text-slate-400">නිවැරදි පිළිතුර තෝරා ප්‍රශ්නය ඉවත් කරන්න (+10 XP)</p>
        </div>
        <button onclick="closeModal()" aria-label="${escapeHtml(t('close'))}" class="text-slate-400 hover:text-slate-900 dark:hover:text-white text-lg">✕</button>
      </div>

      <div class="overflow-y-auto space-y-3 pr-1 flex-1">
        ${pageItems.map((q, localIdx) => {
          const globalIdx = start + localIdx;
          return `
            <div class="surface-subtle rounded-2xl p-3.5">
              <span class="text-[10px] font-bold text-amber-800 dark:text-gold-400 bg-amber-100 dark:bg-gold-400/15 px-2 py-0.5 rounded">${escapeHtml(q.topic)}</span>
              <p class="text-xs sm:text-sm font-bold text-slate-900 dark:text-white mt-2 mb-2.5 leading-relaxed">${escapeHtml(q.q)}</p>
              <div class="grid grid-cols-2 gap-2">
                ${q.options.map((opt, oIdx) => `
                  <button onclick="retryMistake(${globalIdx}, ${oIdx})" class="text-left bg-white dark:bg-midnight-950 hover:border-amber-500 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-800 dark:text-slate-200 transition">
                    <span class="font-bold text-amber-700 dark:text-gold-400">${['A', 'B', 'C', 'D'][oIdx]}.</span> ${escapeHtml(opt)}
                  </button>
                `).join('')}
              </div>
              <details class="mt-2.5">
                <summary class="text-[11px] text-sky-700 dark:text-sky-400 cursor-pointer font-bold">${escapeHtml(t('shortcut_label'))}</summary>
                <p class="text-[11px] text-slate-700 dark:text-slate-300 mt-1.5 bg-slate-100 dark:bg-midnight-950/70 p-2 rounded-lg">${escapeHtml(q.explanation)}</p>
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
    }

    showToast('නිවැරදියි! (+10 XP)', 'success');
    openMistakeBankModal(uiState.mistakePage);
    appHooks.renderApp();
  } else {
    showToast('තවමත් වැරදියි! කෙටි ක්‍රමය කියවා නැවත උත්සාහ කරන්න.', 'error');
  }
}

/*************************************************************************
 * 5. IQ THEORY & PRACTICE ARENA (WITH PRACTICE REFRESH BUTTON)
 *************************************************************************/
export function renderTheoryArena() {
  return `
    <div class="p-4 sm:p-5 space-y-4 animate-fade-up">
      <div>
        <h1 class="text-xl font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('theory_title'))}</h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">${escapeHtml(t('theory_sub'))}</p>
      </div>

      <div class="relative">
        <label for="topic-search-input" class="sr-only">Search Topics</label>
        <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">🔍</span>
        <input id="topic-search-input" type="search" value="${escapeHtml(uiState.topicSearchQuery)}" oninput="handleTopicSearchInput(this.value)"
          placeholder="${escapeHtml(t('search_placeholder'))}"
          class="w-full bg-white dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 focus:border-amber-500 dark:focus:border-gold-400 rounded-2xl pl-10 pr-4 py-3 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none shadow-sm" />
      </div>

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
  const filtered = IQ_TOPICS.filter(item =>
    !q || item.title.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q) || item.keywords.toLowerCase().includes(q)
  );

  if (filtered.length === 0) {
    return `
      <div class="sm:col-span-2 surface-subtle rounded-2xl p-6 text-center">
        <div class="text-2xl mb-1">🔎</div>
        <p class="text-xs font-bold text-slate-700 dark:text-slate-300">"${escapeHtml(uiState.topicSearchQuery)}" — 0 results</p>
      </div>
    `;
  }

  return filtered.map(topic => {
    // PRO users see ALL lessons unlocked as FREE
    const locked = topic.isPro && !isPro;
    const safeTitleArg = topic.title.replace(/'/g, "\\'");
    return `
      <button onclick="${locked ? `promptProUpgrade('${safeTitleArg}')` : `openTopic('${topic.id}')`}"
        class="action-tile text-left surface-card rounded-2xl p-4 flex flex-col justify-between gap-3 ${locked ? 'opacity-85 hover:border-amber-400' : 'hover:border-amber-500 dark:hover:border-gold-400'}">
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-3">
            <div class="w-11 h-11 rounded-2xl ${locked ? 'bg-slate-200 dark:bg-slate-800' : 'bg-amber-100 dark:bg-gold-400/15'} flex items-center justify-center text-2xl shrink-0">
              ${locked ? '🔒' : topic.icon}
            </div>
            <div>
              <h2 class="text-sm font-extrabold text-slate-900 dark:text-white">${topic.title}</h2>
              <p class="text-[11px] text-slate-500 dark:text-slate-400">${topic.subtitle}</p>
            </div>
          </div>
          ${locked
            ? `<span class="text-[10px] font-extrabold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-400/40 px-2 py-0.5 rounded-full shrink-0">${escapeHtml(t('pro_badge'))}</span>`
            : `<span class="text-[10px] font-extrabold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full shrink-0">${escapeHtml(t('free_badge'))}</span>`
          }
        </div>
        <div class="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-700/60">
          <span>📅 ${topic.updated}</span>
          <span class="font-bold text-amber-700 dark:text-gold-400">${escapeHtml(t('questions_label'))} ${topic.practice.length} →</span>
        </div>
      </button>
    `;
  }).join('');
}

export function openTopic(topicId) {
  uiState.activeTopicId = topicId;
  uiState.activeTopicSubTab = 'theory';
  appHooks.renderApp();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

export function closeTopicDetail() {
  uiState.activeTopicId = null;
  appHooks.renderApp();
}

export function setTopicSubTab(tab) {
  uiState.activeTopicSubTab = tab === 'practice' ? 'practice' : 'theory';
  appHooks.renderApp();
}

export function resetTopicPractice(topicId) {
  const topic = IQ_TOPICS.find(item => item.id === topicId);
  if (!topic) return;

  topic.practice.forEach(q => {
    delete uiState.practiceAnswers[q.id];
  });

  showToast(t('reset_practice_toast'), 'info', 2200);
  appHooks.renderApp();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

export function renderTopicDetail() {
  const topic = IQ_TOPICS.find(item => item.id === uiState.activeTopicId);
  if (!topic) return renderTheoryArena();

  const answeredInTopic = topic.practice.filter(q => uiState.practiceAnswers[q.id] !== undefined).length;

  return `
    <div class="p-4 sm:p-5 space-y-4 animate-fade-up">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5">
          <button onclick="closeTopicDetail()" aria-label="Back"
            class="w-9 h-9 rounded-xl surface-subtle flex items-center justify-center text-slate-800 dark:text-white font-bold no-print">←</button>
          <div>
            <h1 class="text-lg font-extrabold text-slate-900 dark:text-white">${topic.icon} ${topic.title}</h1>
            <p class="text-[11px] text-slate-500 dark:text-slate-400">${topic.subtitle} • ${topic.updated}</p>
          </div>
        </div>
        <button onclick="window.print()" class="no-print surface-subtle hover:border-amber-400 text-xs font-bold text-slate-700 dark:text-gold-400 px-3 py-2 rounded-xl flex items-center gap-1.5">
          <span>🖨️</span><span class="hidden sm:inline">${escapeHtml(t('print_btn'))}</span>
        </button>
      </div>

      <div class="grid grid-cols-2 gap-1.5 bg-slate-200 dark:bg-midnight-950 p-1 rounded-2xl no-print">
        <button onclick="setTopicSubTab('theory')" class="py-2 rounded-xl text-xs font-extrabold transition ${uiState.activeTopicSubTab === 'theory' ? 'gold-gradient text-midnight-950' : 'text-slate-600 dark:text-slate-400'}">
          ${escapeHtml(t('tab_theory'))}
        </button>
        <button onclick="setTopicSubTab('practice')" class="py-2 rounded-xl text-xs font-extrabold transition ${uiState.activeTopicSubTab === 'practice' ? 'gold-gradient text-midnight-950' : 'text-slate-600 dark:text-slate-400'}">
          ${escapeHtml(t('tab_practice'))} (${topic.practice.length})
        </button>
      </div>

      ${uiState.activeTopicSubTab === 'theory' ? `
        <div class="space-y-3">
          ${topic.theory.map(item => `
            <article class="surface-card rounded-2xl p-4">
              <h2 class="text-sm font-extrabold text-amber-700 dark:text-gold-400 mb-1.5">${item.title}</h2>
              <p class="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">${item.desc}</p>
            </article>
          `).join('')}

          <div class="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-500/40 rounded-2xl p-4">
            <h2 class="text-xs font-extrabold text-emerald-800 dark:text-emerald-300 mb-1">${escapeHtml(t('worked_example'))}</h2>
            <p class="text-sm font-bold text-slate-900 dark:text-white mb-1">${topic.workedExample.q}</p>
            <p class="text-xs text-emerald-900 dark:text-emerald-100 leading-relaxed">${topic.workedExample.steps}</p>
          </div>

          <button onclick="setTopicSubTab('practice')" class="no-print w-full gold-gradient text-midnight-950 font-extrabold text-sm py-3 rounded-xl shadow-md hover:brightness-105 transition">
            ${escapeHtml(t('start_practice_btn'))}
          </button>
        </div>
      ` : `
        <div class="space-y-3.5">
          <!-- Easy 1-Click Practice Refresh Bar -->
          <div class="no-print flex items-center justify-between gap-2 surface-subtle rounded-2xl px-3.5 py-2.5">
            <span class="text-xs font-bold text-slate-600 dark:text-slate-300">
              ${escapeHtml(t('answered_label'))}: <strong class="text-amber-700 dark:text-gold-400">${answeredInTopic}/${topic.practice.length}</strong>
            </span>
            <button onclick="resetTopicPractice('${topic.id}')"
              class="inline-flex items-center gap-1.5 bg-amber-100 hover:bg-amber-200 dark:bg-gold-400/15 dark:hover:bg-gold-400/25 border border-amber-300 dark:border-gold-400/40 text-amber-900 dark:text-gold-300 text-xs font-extrabold px-3 py-1.5 rounded-xl transition">
              ${escapeHtml(t('reset_practice_btn'))}
            </button>
          </div>

          ${topic.practice.map((q, idx) => {
            const chosen = uiState.practiceAnswers[q.id];
            const answered = chosen !== undefined;
            return `
              <article class="surface-card rounded-2xl p-4">
                <div class="text-[11px] font-extrabold text-amber-700 dark:text-gold-400 mb-1">#${idx + 1}</div>
                <h2 class="text-sm font-bold text-slate-900 dark:text-white leading-relaxed mb-3">${q.q}</h2>
                <div class="space-y-2">
                  ${q.options.map((opt, oIdx) => {
                    let cls = 'bg-slate-50 dark:bg-midnight-950 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-amber-500';
                    if (answered) {
                      if (oIdx === q.correct) cls = 'bg-emerald-50 dark:bg-emerald-950/80 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-bold';
                      else if (oIdx === chosen) cls = 'bg-red-50 dark:bg-red-950/80 border-red-500 text-red-900 dark:text-red-200';
                      else cls = 'bg-slate-50/50 dark:bg-midnight-950/40 border-slate-200 dark:border-slate-800 text-slate-400';
                    }
                    return `
                      <button ${answered ? 'disabled' : ''} onclick="handlePracticeAnswer('${q.id}', ${oIdx})"
                        class="w-full text-left border rounded-xl px-3.5 py-2.5 text-xs sm:text-sm transition flex items-center justify-between ${cls}">
                        <span><strong class="mr-2">${['A', 'B', 'C', 'D'][oIdx]}.</strong> ${opt}</span>
                        ${answered && oIdx === q.correct ? '<span>✅</span>' : (answered && oIdx === chosen ? '<span>❌</span>' : '')}
                      </button>
                    `;
                  }).join('')}
                </div>
                ${answered ? `
                  <div class="mt-3 p-3 rounded-xl bg-sky-50 dark:bg-midnight-950/80 border border-sky-300 dark:border-sky-500/30 text-xs text-slate-800 dark:text-sky-100 leading-relaxed">
                    <strong class="text-amber-700 dark:text-gold-400">${escapeHtml(t('shortcut_label'))}</strong> ${q.explanation}
                  </div>
                ` : ''}
              </article>
            `;
          }).join('')}

          ${answeredInTopic > 0 ? `
            <button onclick="resetTopicPractice('${topic.id}')" class="no-print w-full surface-card hover:border-amber-400 text-amber-700 dark:text-gold-400 font-extrabold text-xs py-3 rounded-xl transition">
              ${escapeHtml(t('reset_practice_btn'))}
            </button>
          ` : ''}
        </div>
      `}
    </div>
  `;
}

export async function handlePracticeAnswer(qId, selectedIdx) {
  const topic = IQ_TOPICS.find(item => item.id === uiState.activeTopicId);
  if (!topic) return;
  const q = topic.practice.find(item => item.id === qId);
  if (!q) return;

  uiState.practiceAnswers[qId] = selectedIdx;

  if (selectedIdx === q.correct) {
    const nextXp = appState.user.xp + 15;
    const res = await syncProfileSafeUpdate({ xp_points: nextXp });
    if (res.ok) {
      appState.user.xp = nextXp;
      showToast('නිවැරදියි! +15 XP 🎉', 'success', 2000);
    }
  } else {
    addMistake(q);
    showToast('වැරදියි — Mistake Bank එකට සුරැකුණා.', 'error', 2400);
  }
  appHooks.renderApp();
}

export function promptProUpgrade(itemName) {
  openModal(`
    <div class="p-6 text-center">
      <div class="text-4xl mb-2">👑</div>
      <h3 class="text-base font-extrabold text-slate-900 dark:text-white">"${escapeHtml(itemName)}" — PRO</h3>
      <p class="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
        සියලුම IQ පාඩම් සහ Timed Model Papers විවෘත කිරීමට මාසික <strong>රු. 900/-</strong> හෝ 3-මාසික <strong>රු. 2,200/-</strong> සැලසුම ලබාගන්න.
      </p>
      <div class="flex gap-2.5 mt-5">
        <button onclick="closeModal()" class="flex-1 surface-subtle text-slate-700 dark:text-slate-300 text-xs font-bold py-3 rounded-xl">${escapeHtml(t('cancel'))}</button>
        <button onclick="closeModal(); navigateTo('pro');" class="flex-1 gold-gradient text-midnight-950 text-xs font-extrabold py-3 rounded-xl">${escapeHtml(t('nav_pro'))} →</button>
      </div>
    </div>
  `);
}