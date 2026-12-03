/*************************************************************************
 * IQ Guru (IQ ගුරු) — Dashboard, Profile Edit, Daily Challenge,
 *                     Mistake Bank & IQ Theory / Practice Arena
 * File: js/dashboard-theory.js
 *************************************************************************/

import { escapeHtml } from './security-supabase.js';
import { EXAM_OPTIONS, IQ_TOPICS, DAILY_SPRINT_QUESTIONS } from './data.js';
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
  showToast,
  openModal,
  closeModal,
  renderAppFooter
} from './state-utils.js';

let searchDebounceTimer = null;
let dailyIndex = 0;
let dailyScore = 0;

/*************************************************************************
 * 1. USER DASHBOARD
 *************************************************************************/
export function renderDashboard() {
  const lvl = getLevelInfo(appState.user.xp);
  const stats = getAggregatedStats();
  const rank = getUserRank();

  const planBadge = appState.user.plan === 'pro'
    ? `<span class="bg-emerald-100 dark:bg-emerald-500/20 border border-emerald-400/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-extrabold px-2.5 py-1 rounded-full">👑 PRO ACTIVE</span>`
    : appState.user.plan === 'pending'
    ? `<span class="bg-amber-100 dark:bg-amber-500/20 border border-amber-400/60 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold px-2.5 py-1 rounded-full">⏳ SLIP PENDING</span>`
    : `<span class="bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 text-[10px] font-extrabold px-2.5 py-1 rounded-full">FREE ACCOUNT</span>`;

  return `
    <div class="p-4 sm:p-5 space-y-4 animate-fade-up">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <p class="text-xs text-slate-500 dark:text-slate-400">ආයුබෝවන් 👋</p>
          <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white truncate">${escapeHtml(appState.user.nickname)}</h1>
          <button onclick="openEditProfileModal()" class="mt-1.5 inline-flex items-center gap-1.5 bg-amber-50 dark:bg-midnight-800 border border-amber-300 dark:border-gold-400/35 rounded-full px-3 py-1 text-[11px] font-bold text-amber-800 dark:text-gold-400 hover:brightness-95 transition">
            <span>🎯 ${escapeHtml(appState.user.targetExam)}</span>
            <span class="opacity-70 text-[10px]">✎</span>
          </button>
        </div>
        <div class="text-right flex flex-col items-end gap-1.5 shrink-0">
          ${planBadge}
          <div class="inline-flex items-center gap-1 bg-orange-100 dark:bg-orange-500/15 border border-orange-300 dark:border-orange-400/30 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-orange-800 dark:text-orange-300">
            <span>🔥</span><span>${appState.user.streak} දින Streak</span>
          </div>
        </div>
      </div>

      <section class="surface-card rounded-3xl p-4 gold-glow">
        <div class="flex items-center justify-between mb-2">
          <div>
            <span class="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">වත්මන් මට්ටම (User Level)</span>
            <h2 class="text-lg font-extrabold ${lvl.color}">Level ${lvl.level} • ${lvl.title}</h2>
          </div>
          <div class="text-right">
            <div class="text-lg font-extrabold text-amber-600 dark:text-gold-400">${appState.user.xp} <span class="text-xs font-semibold text-slate-500 dark:text-slate-300">XP</span></div>
            <div class="text-[10px] text-slate-500 dark:text-slate-400">ඊළඟ මට්ටම: ${lvl.nextXp} XP</div>
          </div>
        </div>
        <div class="w-full h-2.5 bg-slate-200 dark:bg-midnight-950 rounded-full overflow-hidden">
          <div class="h-full gold-gradient rounded-full transition-all duration-500" style="width: ${lvl.pct}%"></div>
        </div>
        <div class="flex justify-between text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-1.5">
          <span>Beginner</span><span>Challenger</span><span>Speed Master</span><span>Exam Ready</span>
        </div>
      </section>

      <section class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div class="surface-subtle rounded-2xl p-3">
          <div class="text-[11px] text-slate-500 dark:text-slate-400">සම්පූර්ණ පත්‍ර</div>
          <div class="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">${stats.count}</div>
        </div>
        <div class="surface-subtle rounded-2xl p-3">
          <div class="text-[11px] text-slate-500 dark:text-slate-400">නිරවද්‍යතාව</div>
          <div class="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">${stats.accuracy}%</div>
        </div>
        <div class="surface-subtle rounded-2xl p-3">
          <div class="text-[11px] text-slate-500 dark:text-slate-400">සාමාන්‍ය වේගය</div>
          <div class="text-xl font-extrabold ${stats.avgSpeed > 55 ? 'text-amber-600 dark:text-amber-400' : 'text-sky-600 dark:text-sky-400'} mt-0.5">
            ${stats.avgSpeed > 0 ? stats.avgSpeed + 's' : '--'}
          </div>
        </div>
        <button onclick="navigateTo('ranks')" class="text-left surface-subtle rounded-2xl p-3 hover:border-amber-400 dark:hover:border-gold-400/50 transition">
          <div class="text-[11px] text-slate-500 dark:text-slate-400">සතිපතා ස්ථානය</div>
          <div class="text-xl font-extrabold text-amber-600 dark:text-gold-400 mt-0.5">#${rank}</div>
        </button>
      </section>

      <section class="space-y-3">
        <h2 class="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">ඉක්මන් පුහුණු අංග</h2>

        <button onclick="startExam('paper_01')" class="w-full text-left gold-gradient rounded-2xl p-4 shadow-lg hover:brightness-105 active:scale-[0.98] transition flex items-center justify-between gap-3">
          <div>
            <span class="inline-block bg-midnight-950/90 text-gold-400 text-[10px] font-extrabold px-2 py-0.5 rounded-md mb-1">FREE DIAGNOSTIC PAPER</span>
            <div class="text-sm sm:text-base font-extrabold text-midnight-950">නොමිලේ Diagnostic Model Paper එක කරන්න</div>
            <div class="text-[11px] text-midnight-900 font-semibold mt-0.5">ප්‍රශ්න 10 • විනාඩි 10 • වේගය සහ Level වාර්තාව</div>
          </div>
          <div class="w-10 h-10 rounded-full bg-midnight-950 text-gold-400 flex items-center justify-center font-extrabold text-lg shrink-0">▶</div>
        </button>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button onclick="navigateTo('theory')" class="text-left surface-card hover:border-amber-400 dark:hover:border-gold-400/50 rounded-2xl p-3.5 transition flex items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <div class="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-gold-400/15 border border-amber-300 dark:border-gold-400/30 flex items-center justify-center text-xl shrink-0">📖</div>
              <div>
                <h3 class="text-sm font-bold text-slate-900 dark:text-white">IQ Theory & Practice</h3>
                <p class="text-[11px] text-slate-500 dark:text-slate-400">පාඩම් 6ක් සහ කෙටි ක්‍රම</p>
              </div>
            </div>
            <span class="text-slate-400 text-lg">›</span>
          </button>

          <button onclick="openMistakeBankModal(1)" class="text-left surface-card hover:border-red-400 rounded-2xl p-3.5 transition flex items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <div class="w-11 h-11 rounded-2xl bg-red-100 dark:bg-red-500/15 border border-red-300 dark:border-red-400/30 flex items-center justify-center text-xl shrink-0">🧠</div>
              <div>
                <h3 class="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>Mistake Bank</span>
                  <span class="text-[10px] font-extrabold ${appState.mistakeBank.length > 0 ? 'bg-red-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'} px-2 py-0.5 rounded-full">${appState.mistakeBank.length}</span>
                </h3>
                <p class="text-[11px] text-slate-500 dark:text-slate-400">වැරදුණු ප්‍රශ්න නැවත පුහුණු</p>
              </div>
            </div>
            <span class="text-slate-400 text-lg">›</span>
          </button>

          <button onclick="openDailyChallengeModal()" class="text-left surface-card hover:border-sky-400 rounded-2xl p-3.5 transition flex items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <div class="w-11 h-11 rounded-2xl bg-sky-100 dark:bg-sky-500/20 border border-sky-300 dark:border-sky-400/30 flex items-center justify-center text-xl shrink-0">⚡</div>
              <div>
                <h3 class="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <span>Daily Challenge</span>
                  ${appState.user.dailyChallengeDone
                    ? `<span class="text-[10px] bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded-full">✓</span>`
                    : `<span class="text-[10px] bg-amber-100 dark:bg-gold-400/20 text-amber-700 dark:text-gold-300 px-1.5 py-0.5 rounded-full">+50 XP</span>`}
                </h3>
                <p class="text-[11px] text-slate-500 dark:text-slate-400">වේගවත් ප්‍රශ්න 3ක අභියෝගය</p>
              </div>
            </div>
            <span class="text-slate-400 text-lg">›</span>
          </button>

          <button onclick="navigateTo('ranks')" class="text-left surface-card hover:border-amber-400 rounded-2xl p-3.5 transition flex items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <div class="w-11 h-11 rounded-2xl bg-emerald-100 dark:bg-emerald-500/15 border border-emerald-300 dark:border-emerald-400/30 flex items-center justify-center text-xl shrink-0">🏆</div>
              <div>
                <h3 class="text-sm font-bold text-slate-900 dark:text-white">Weekly Scoreboard</h3>
                <p class="text-[11px] text-slate-500 dark:text-slate-400">ඔබේ ස්ථානය: #${rank} • සජීවී තරගය</p>
              </div>
            </div>
            <span class="text-slate-400 text-lg">›</span>
          </button>
        </div>
      </section>

      ${renderAppFooter()}
    </div>
  `;
}

/*************************************************************************
 * 2. PROFILE EDIT MODAL (VERIFIED DB PERSISTENCE)
 *************************************************************************/
export function openEditProfileModal() {
  openModal(`
    <div class="p-5 space-y-3.5">
      <div class="flex items-center justify-between">
        <h3 class="text-base font-extrabold text-slate-900 dark:text-white">ගිණුම් විස්තර යාවත්කාලීන කරන්න</h3>
        <button onclick="closeModal()" aria-label="වසන්න" class="text-slate-400 hover:text-slate-900 dark:hover:text-white text-xl">✕</button>
      </div>
      <div>
        <label for="edit-nick" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Nickname (Scoreboard හි පෙනෙන නම)</label>
        <input id="edit-nick" type="text" maxlength="32" value="${escapeHtml(appState.user.nickname)}"
          class="w-full bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none" />
      </div>
      <div>
        <label for="edit-phone" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">WhatsApp / දුරකථන අංකය (විකල්ප)</label>
        <input id="edit-phone" type="tel" maxlength="15" value="${escapeHtml(appState.user.phone)}" placeholder="07X XXX XXXX"
          class="w-full bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none" />
      </div>
      <div>
        <label for="edit-exam" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">ඉලක්කගත විභාගය</label>
        <select id="edit-exam" class="w-full bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none">
          ${EXAM_OPTIONS.map(ex => `<option value="${ex}" ${appState.user.targetExam === ex ? 'selected' : ''}>${ex}</option>`).join('')}
        </select>
      </div>
      <button id="save-profile-btn" onclick="saveProfileEdits()" class="w-full gold-gradient text-midnight-950 font-extrabold text-sm py-3 rounded-xl shadow disabled:opacity-50">
        සුරකින්න (Save) ✓
      </button>
    </div>
  `);
}

export async function saveProfileEdits() {
  const btn = document.getElementById('save-profile-btn');
  const nick = ((document.getElementById('edit-nick')?.value || '').trim() || appState.user.nickname).slice(0, 32);
  const phone = (document.getElementById('edit-phone')?.value || '').replace(/[^0-9+\s-]/g, '').trim().slice(0, 15);
  const examSelect = document.getElementById('edit-exam')?.value;
  const exam = EXAM_OPTIONS.includes(examSelect) ? examSelect : appState.user.targetExam;

  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Supabase හි සුරකිමින් පවතී...';
  }

  const res = await syncProfileSafeUpdate({
    nickname: nick,
    phone: phone || null,
    target_exam: exam
  });

  if (!res.ok) {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'සුරකින්න (Save) ✓';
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
 * 3. DAILY CHALLENGE & SMART MISTAKE BANK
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
        <span class="text-xs font-extrabold text-amber-700 dark:text-gold-400">⚡ Daily Challenge (${dailyIndex + 1}/${DAILY_SPRINT_QUESTIONS.length})</span>
        <button onclick="closeModal()" aria-label="වසන්න" class="text-slate-400 hover:text-slate-900 dark:hover:text-white">✕</button>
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
      <h3 class="text-lg font-extrabold text-slate-900 dark:text-white">Daily Challenge සම්පූර්ණයි!</h3>
      <p class="text-sm text-slate-600 dark:text-slate-300 mt-1">ඔබ ප්‍රශ්න ${DAILY_SPRINT_QUESTIONS.length}න් <strong class="text-emerald-600 dark:text-emerald-400">${dailyScore}ක්</strong> නිවැරදියි.</p>
      <div class="inline-block bg-amber-100 dark:bg-gold-400/20 border border-amber-400 text-amber-800 dark:text-gold-300 font-extrabold text-sm px-4 py-1.5 rounded-full mt-3">
        ${res.ok ? `+${bonusXp} XP ලැබුණා!` : 'XP සුරැකීමේ දෝෂයකි'}
      </div>
      <button onclick="closeModal(); renderApp();" class="w-full mt-5 gold-gradient text-midnight-950 font-extrabold text-sm py-3 rounded-xl">Dashboard වෙත යන්න</button>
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
        <button onclick="closeModal()" class="mt-5 w-full surface-subtle text-slate-800 dark:text-white text-sm font-bold py-2.5 rounded-xl">වසන්න</button>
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
          <h3 class="text-base font-extrabold text-slate-900 dark:text-white">🧠 Smart Mistake Bank (${total})</h3>
          <p class="text-[11px] text-slate-500 dark:text-slate-400">නිවැරදි පිළිතුර තෝරා ප්‍රශ්නය ඉවත් කරන්න (+10 XP)</p>
        </div>
        <button onclick="closeModal()" aria-label="වසන්න" class="text-slate-400 hover:text-slate-900 dark:hover:text-white text-lg">✕</button>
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
                <summary class="text-[11px] text-sky-700 dark:text-sky-400 cursor-pointer font-bold">💡 කෙටි ක්‍රමය (Shortcut) බලන්න</summary>
                <p class="text-[11px] text-slate-700 dark:text-slate-300 mt-1.5 bg-slate-100 dark:bg-midnight-950/70 p-2 rounded-lg">${escapeHtml(q.explanation)}</p>
              </details>
            </div>
          `;
        }).join('')}
      </div>

      ${totalPages > 1 ? `
        <div class="flex items-center justify-between pt-3 mt-3 border-t border-slate-200 dark:border-slate-700 shrink-0 text-xs">
          <button ${uiState.mistakePage <= 1 ? 'disabled' : ''} onclick="openMistakeBankModal(${uiState.mistakePage - 1})"
            class="px-3 py-1.5 rounded-lg surface-subtle font-bold disabled:opacity-40">← පෙර</button>
          <span class="font-semibold text-slate-500 dark:text-slate-400">පිටුව ${uiState.mistakePage} / ${totalPages}</span>
          <button ${uiState.mistakePage >= totalPages ? 'disabled' : ''} onclick="openMistakeBankModal(${uiState.mistakePage + 1})"
            class="px-3 py-1.5 rounded-lg surface-subtle font-bold disabled:opacity-40">ඊළඟ →</button>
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

    showToast('නිවැරදියි! ප්‍රශ්නය Mistake Bank එකෙන් ඉවත් කළා (+10 XP)', 'success');
    openMistakeBankModal(uiState.mistakePage);
    appHooks.renderApp();
  } else {
    showToast('තවමත් වැරදියි! කෙටි ක්‍රමය කියවා නැවත උත්සාහ කරන්න.', 'error');
  }
}

/*************************************************************************
 * 4. IQ THEORY & PRACTICE ARENA
 *************************************************************************/
export function renderTheoryArena() {
  return `
    <div class="p-4 sm:p-5 space-y-4 animate-fade-up">
      <div>
        <h1 class="text-xl font-extrabold text-slate-900 dark:text-white">📖 IQ Theory & Practice Arena</h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">කෙටි ක්‍රම ඉගෙනගෙන ක්ෂණික පෙරහුරු ප්‍රශ්න සම්පූර්ණ කරන්න.</p>
      </div>

      <div class="relative">
        <label for="topic-search-input" class="sr-only">IQ මාතෘකා සොයන්න</label>
        <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">🔍</span>
        <input id="topic-search-input" type="search" value="${escapeHtml(uiState.topicSearchQuery)}" oninput="handleTopicSearchInput(this.value)"
          placeholder="මාතෘකාව සොයන්න (උදා: අංක රටා, වයස්, දිශාවන්, සම්භාවිතාව...)"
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
  const filtered = IQ_TOPICS.filter(t =>
    !q || t.title.toLowerCase().includes(q) || t.subtitle.toLowerCase().includes(q) || t.keywords.toLowerCase().includes(q)
  );

  if (filtered.length === 0) {
    return `
      <div class="sm:col-span-2 surface-subtle rounded-2xl p-6 text-center">
        <div class="text-2xl mb-1">🔎</div>
        <p class="text-xs font-bold text-slate-700 dark:text-slate-300">"${escapeHtml(uiState.topicSearchQuery)}" සඳහා ගැළපෙන පාඩමක් හමු නොවීය.</p>
      </div>
    `;
  }

  return filtered.map(t => {
    const locked = t.isPro && !isPro;
    return `
      <button onclick="${locked ? `promptProUpgrade('${t.title}')` : `openTopic('${t.id}')`}"
        class="text-left surface-card rounded-2xl p-4 transition flex flex-col justify-between gap-3 ${locked ? 'opacity-85 hover:border-amber-400' : 'hover:border-amber-500 dark:hover:border-gold-400'}">
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-3">
            <div class="w-11 h-11 rounded-2xl ${locked ? 'bg-slate-200 dark:bg-slate-800' : 'bg-amber-100 dark:bg-gold-400/15'} flex items-center justify-center text-2xl shrink-0">
              ${locked ? '🔒' : t.icon}
            </div>
            <div>
              <h2 class="text-sm font-extrabold text-slate-900 dark:text-white">${t.title}</h2>
              <p class="text-[11px] text-slate-500 dark:text-slate-400">${t.subtitle}</p>
            </div>
          </div>
          ${locked
            ? `<span class="text-[10px] font-extrabold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-400/40 px-2 py-0.5 rounded-full shrink-0">PRO</span>`
            : `<span class="text-[10px] font-extrabold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full shrink-0">FREE</span>`
          }
        </div>
        <div class="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-700/60">
          <span>📅 ${t.updated}</span>
          <span class="font-bold text-amber-700 dark:text-gold-400">ප්‍රශ්න ${t.practice.length} →</span>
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

export function renderTopicDetail() {
  const topic = IQ_TOPICS.find(t => t.id === uiState.activeTopicId);
  if (!topic) return renderTheoryArena();

  return `
    <div class="p-4 sm:p-5 space-y-4 animate-fade-up">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5">
          <button onclick="closeTopicDetail()" aria-label="ආපසු යන්න"
            class="w-9 h-9 rounded-xl surface-subtle flex items-center justify-center text-slate-800 dark:text-white font-bold no-print">←</button>
          <div>
            <h1 class="text-lg font-extrabold text-slate-900 dark:text-white">${topic.icon} ${topic.title}</h1>
            <p class="text-[11px] text-slate-500 dark:text-slate-400">${topic.subtitle} • ${topic.updated}</p>
          </div>
        </div>
        <button onclick="window.print()" class="no-print surface-subtle hover:border-amber-400 text-xs font-bold text-slate-700 dark:text-gold-400 px-3 py-2 rounded-xl flex items-center gap-1.5">
          <span>🖨️</span><span class="hidden sm:inline">Print</span>
        </button>
      </div>

      <div class="grid grid-cols-2 gap-1.5 bg-slate-200 dark:bg-midnight-950 p-1 rounded-2xl no-print">
        <button onclick="setTopicSubTab('theory')" class="py-2 rounded-xl text-xs font-extrabold transition ${uiState.activeTopicSubTab === 'theory' ? 'gold-gradient text-midnight-950' : 'text-slate-600 dark:text-slate-400'}">
          සිද්ධාන්ත & කෙටි ක්‍රම
        </button>
        <button onclick="setTopicSubTab('practice')" class="py-2 rounded-xl text-xs font-extrabold transition ${uiState.activeTopicSubTab === 'practice' ? 'gold-gradient text-midnight-950' : 'text-slate-600 dark:text-slate-400'}">
          පෙරහුරු ප්‍රශ්න (${topic.practice.length})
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
            <h2 class="text-xs font-extrabold text-emerald-800 dark:text-emerald-300 mb-1">💡 විසඳූ උදාහරණය (Worked Example)</h2>
            <p class="text-sm font-bold text-slate-900 dark:text-white mb-1">${topic.workedExample.q}</p>
            <p class="text-xs text-emerald-900 dark:text-emerald-100 leading-relaxed">${topic.workedExample.steps}</p>
          </div>

          <button onclick="setTopicSubTab('practice')" class="no-print w-full gold-gradient text-midnight-950 font-extrabold text-sm py-3 rounded-xl shadow-md hover:brightness-105 transition">
            පෙරහුරු ප්‍රශ්න ආරම්භ කරන්න →
          </button>
        </div>
      ` : `
        <div class="space-y-3.5">
          ${topic.practice.map((q, idx) => {
            const chosen = uiState.practiceAnswers[q.id];
            const answered = chosen !== undefined;
            return `
              <article class="surface-card rounded-2xl p-4">
                <div class="text-[11px] font-extrabold text-amber-700 dark:text-gold-400 mb-1">ප්‍රශ්නය ${idx + 1}</div>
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
                    <strong class="text-amber-700 dark:text-gold-400">💡 කෙටි ක්‍රමය:</strong> ${q.explanation}
                  </div>
                ` : ''}
              </article>
            `;
          }).join('')}
        </div>
      `}
    </div>
  `;
}

export async function handlePracticeAnswer(qId, selectedIdx) {
  const topic = IQ_TOPICS.find(t => t.id === uiState.activeTopicId);
  if (!topic) return;
  const q = topic.practice.find(item => item.id === qId);
  if (!q) return;

  uiState.practiceAnswers[qId] = selectedIdx;

  if (selectedIdx === q.correct) {
    const nextXp = appState.user.xp + 15;
    const res = await syncProfileSafeUpdate({ xp_points: nextXp });
    if (res.ok) {
      appState.user.xp = nextXp;
      showToast('නිවැරදියි! +15 XP ලැබුණා 🎉', 'success', 2000);
    }
  } else {
    addMistake(q);
    showToast('වැරදියි — Smart Mistake Bank එකට සුරැකුණා.', 'error', 2400);
  }
  appHooks.renderApp();
}

export function promptProUpgrade(itemName) {
  openModal(`
    <div class="p-6 text-center">
      <div class="text-4xl mb-2">👑</div>
      <h3 class="text-base font-extrabold text-slate-900 dark:text-white">"${escapeHtml(itemName)}" — PRO අංගයකි</h3>
      <p class="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
        සියලුම IQ පාඩම්, කෙටි ක්‍රම සහ PRO Model Papers විවෘත කිරීමට මාසික <strong>රු. 900/-</strong> හෝ 3-මාසික <strong>රු. 2,200/-</strong> සැලසුම ලබාගන්න.
      </p>
      <div class="flex gap-2.5 mt-5">
        <button onclick="closeModal()" class="flex-1 surface-subtle text-slate-700 dark:text-slate-300 text-xs font-bold py-3 rounded-xl">පසුව</button>
        <button onclick="closeModal(); navigateTo('pro');" class="flex-1 gold-gradient text-midnight-950 text-xs font-extrabold py-3 rounded-xl">සැලසුම් බලන්න →</button>
      </div>
    </div>
  `);
}