/*************************************************************************
 * IQ Guru (IQ ගුරු) — Trilingual High-Conversion PRO Plans, Step-by-Step
 *                     Visual Receipt Upload, Referral Discount & Admin Panel
 * File: js/pro-admin.js
 *************************************************************************/

import {
  sb,
  SUPABASE_HOST,
  escapeHtml,
  validateSafeUrl,
  validateImageMagicBytes,
  sanitizeCsvCell
} from './security-supabase.js';

import { BANK_ACCOUNTS } from './data.js';
import { getLang, t } from './i18n.js';

import {
  appState,
  uiState,
  appHooks,
  getUtmData,
  canInviteFriends,
  hasReferralDiscount,
  renderProExpiryBanner,
  showToast,
  openModal,
  closeModal,
  renderAppFooter
} from './state-utils.js';

let showRenewCheckout = false;

function lbl(si, en, ta) {
  const l = getLang();
  return l === 'en' ? en : (l === 'ta' ? ta : si);
}

function formatFileSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function toggleRenewCheckout() {
  showRenewCheckout = !showRenewCheckout;
  appHooks.renderApp();
}

export function clearSelectedSlip() {
  uiState.selectedSlipFile = null;
  if (uiState.uploadedSlipPreviewUrl) {
    URL.revokeObjectURL(uiState.uploadedSlipPreviewUrl);
    uiState.uploadedSlipPreviewUrl = null;
  }
  const input = document.getElementById('slip-file-input');
  if (input) input.value = '';
  appHooks.renderApp();
}

window.toggleRenewCheckout = toggleRenewCheckout;
window.clearSelectedSlip = clearSelectedSlip;

/*************************************************************************
 * 1. TRILINGUAL PRO SUBSCRIPTION VIEW (HIGH-CONVERSION 3-STEP CHECKOUT)
 *************************************************************************/
export function setSelectedPlanType(planType) {
  uiState.selectedPlanType = planType === 'monthly' ? 'monthly' : '3month';
  appHooks.renderApp();
}

export function setSelectedPayMethod(method) {
  uiState.selectedPayMethod = method === 'payhere' ? 'payhere' : 'bank';
  appHooks.renderApp();
}

export function renderProUpgrade() {
  const isPro = appState.user.plan === 'pro';
  const isPending = appState.user.plan === 'pending';
  const isPaidMember = canInviteFriends();
  const hasDiscount = hasReferralDiscount();
  const discount = hasDiscount ? 150 : 0;

  const monthlyFinal = 900 - discount;
  const threeMonthFinal = 2200 - discount;
  const monthlyPerDay = Math.round(monthlyFinal / 30);
  const threeMonthPerMonth = Math.round(threeMonthFinal / 3);
  const threeMonthSavings = (monthlyFinal * 3) - threeMonthFinal;

  const is3Month = uiState.selectedPlanType === '3month';
  const finalAmount = is3Month ? threeMonthFinal : monthlyFinal;
  const priceStr = `Rs. ${finalAmount.toLocaleString('en-US')}/-`;
  const durationLabel = is3Month
    ? lbl('දින 90 (මාස 3)', '90 Days (3 Months)', '90 நாட்கள் (3 மாதங்கள்)')
    : lbl('දින 30 (මාස 1)', '30 Days (1 Month)', '30 நாட்கள் (1 மாதம்)');

  const expiryLabel = appState.user.planExpiresAt
    ? ` • ${t('valid_until')}: ${new Date(appState.user.planExpiresAt).toLocaleDateString('en-LK')}`
    : '';

  const showCheckoutForm = !isPro || showRenewCheckout;
  const hasSlipSelected = Boolean(uiState.selectedSlipFile && uiState.uploadedSlipPreviewUrl);
  const slipName = uiState.selectedSlipFile?.name || '';
  const slipSize = uiState.selectedSlipFile ? formatFileSize(uiState.selectedSlipFile.size) : '';

  const waSupportUrl = `https://wa.me/94702529347?text=${encodeURIComponent(
    `Hello IQ Guru! PRO Pass (${priceStr} - ${is3Month ? '90 Days' : '30 Days'}) \vert{} Email: ${appState.user.email || appState.user.nickname}`
  )}`;

  const proBenefits = [
    {
      icon: '📖',
      si: 'සියලුම විෂය පාඩම් & කෙටි ක්‍රම (IQ, GK, භාෂාව, විශේෂ)',
      en: 'All Subject Lessons & Shortcuts (IQ, GK, Language, Special)',
      ta: 'அனைத்துப் பாடங்களும் குறுக்குவழிகளும் (IQ, GK, மொழி, சிறப்பு)'
    },
    {
      icon: '📜',
      si: 'සැබෑ පසුගිය විභාග ප්‍රශ්න පත්‍ර (Past Papers) සම්පූර්ණ විවරණ සමඟ',
      en: 'Official Past Exam Papers with Step-by-Step Explanations',
      ta: 'விளக்கங்களுடன் கூடிய கடந்தகால வினாத்தாள்கள் (Past Papers)'
    },
    {
      icon: '⏱️',
      si: 'ප්‍රශ්න 50 පූර්ණ ආදර්ශ පත්‍ර — Study Mode & Real Exam Mode',
      en: 'Full 50-MCQ Model Papers — Study Mode & Timed Exam Mode',
      ta: 'முழு 50-MCQ மாதிரி வினாத்தாள்கள் — பயிற்சி & தேர்வு முறை'
    },
    {
      icon: '🎯',
      si: 'SLAS, MSO, සුරාබදු, පුස්තකාල, IRD, SLFS, බැංකු හා නීති විභාග',
      en: 'Covers SLAS, MSO, Excise, Librarian, IRD, SLFS, Banking & Law',
      ta: 'SLAS, MSO, மதுவரி, நூலகர், IRD, SLFS, வங்கி & சட்டத் தேர்வுகள்'
    },
    {
      icon: '🧠',
      si: 'Smart Mistake Bank, වේගය හා ලකුණු විශ්ලේෂණය',
      en: 'Smart Mistake Bank, Speed & Accuracy Performance Analytics',
      ta: 'தவறுகள் வங்கி, வேகம் மற்றும் துல்லியப் பகுப்பாய்வு'
    },
    {
      icon: '🎁',
      si: 'යාළුවන් Invite කර අමතර PRO දින +5 බැගින් නොමිලේ',
      en: 'Invite Friends & Earn +5 Free PRO Days per Referral',
      ta: 'நண்பர்களை அழைத்து +5 இலவச PRO நாட்கள் பெறுங்கள்'
    }
  ];

  return `
    <div class="p-4 sm:p-5 pb-32 space-y-4 animate-fade-up">
      <!-- PRO Expiry Reminder Banner -->
      ${renderProExpiryBanner()}

      <!-- Header -->
      <div class="flex items-start justify-between gap-2">
        <div>
          <h1 class="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
            <span>👑</span>
            <span>${escapeHtml(lbl('IQ Guru PRO සැලසුම්', 'IQ Guru PRO Plans', 'IQ Guru PRO திட்டங்கள்'))}</span>
          </h1>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            ${escapeHtml(lbl(
              'රජයේ ඕනෑම තරග විභාගයක් ජය ගැනීමට All-in-One පූර්ණ ප්‍රවේශය',
              'All-in-One Unlimited Access to Ace Any Sri Lankan Gov Exam',
              'எந்த அரசுப் போட்டித் தேர்விலும் வெற்றி பெற முழு அணுகல்'
            ))}
          </p>
        </div>
        <button onclick="openFaqModal()"
          class="surface-subtle hover:border-amber-400 dark:hover:border-gold-400/50 text-[11px] font-bold text-amber-700 dark:text-gold-400 px-3 py-1.5 rounded-xl shrink-0 transition">
          ❓ FAQ
        </button>
      </div>

      <!-- Active PRO or Pending Slip Status Banner -->
      ${isPro ? `
        <div class="bg-emerald-50 dark:bg-emerald-950/65 border border-emerald-400/70 rounded-2xl p-4 space-y-3">
          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-2xl shrink-0">🎉</div>
              <div class="min-w-0">
                <div class="text-sm font-extrabold text-emerald-900 dark:text-emerald-300">${escapeHtml(t('pro_active_msg'))}</div>
                <div class="text-xs text-emerald-800 dark:text-emerald-100/90 mt-0.5 truncate">${escapeHtml(appState.user.planLabel)}${escapeHtml(expiryLabel)}</div>
              </div>
            </div>
          </div>
          <button onclick="toggleRenewCheckout()"
            class="w-full py-2 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-emerald-400/50 text-emerald-800 dark:text-emerald-300 text-xs font-extrabold hover:bg-emerald-500/15 transition">
            ${showRenewCheckout
              ? escapeHtml(lbl('▲ ගෙවීම් කොටස සඟවන්න', '▲ Hide Renewal Options', '▲ புதுப்பித்தல் பகுதியை மறை'))
              : escapeHtml(lbl('🔄 සැලසුම කල්තියා දීර්ඝ කරන්න (Renew / Extend)', '🔄 Renew or Extend PRO Early', '🔄 PRO காலத்தை நீட்டிக்கவும்'))}
          </button>
        </div>
      ` : isPending ? `
        <div class="bg-amber-50 dark:bg-amber-950/65 border border-amber-400 rounded-2xl p-4 space-y-2.5 text-center">
          <div class="text-3xl">⏳</div>
          <div class="text-sm font-extrabold text-amber-900 dark:text-amber-300">${escapeHtml(t('slip_pending_msg'))}</div>
          <p class="text-xs text-amber-800 dark:text-amber-100/90 leading-relaxed">${escapeHtml(t('slip_pending_desc'))}</p>
          <a href="${waSupportUrl}" target="_blank" rel="noopener noreferrer"
            class="inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold px-4 py-2 rounded-xl shadow transition">
            💬 ${escapeHtml(lbl('WhatsApp හරහා කඩිනම් කරන්න', 'Fast-Track via WhatsApp', 'WhatsApp மூலம் விரைவுபடுத்தவும்'))}
          </a>
        </div>
      ` : ''}

      <!-- Paid PRO Referral Card -->
      ${isPaidMember ? `
        <button onclick="openReferralModal()"
          class="action-tile w-full text-left bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-500/40 rounded-2xl p-3.5 flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="text-xs font-extrabold text-emerald-800 dark:text-emerald-300">${escapeHtml(t('ref_card_title'))}</div>
            <div class="text-[11px] text-emerald-700 dark:text-emerald-200/80 mt-0.5 truncate">${escapeHtml(t('ref_card_sub'))}</div>
          </div>
          <span class="shrink-0 whitespace-nowrap bg-emerald-600 text-white text-[11px] font-extrabold px-3 py-1.5 rounded-xl">${escapeHtml(t('ref_card_cta'))}</span>
        </button>
      ` : ''}

      <!-- Pitch Card: Why Upgrade to PRO? (Point-by-Point All-in-One Value) -->
      <section class="hero-banner rounded-3xl p-4 sm:p-5 text-slate-100 space-y-3">
        <div class="relative z-10 space-y-3">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <h2 class="text-xs sm:text-sm font-extrabold text-amber-300 uppercase tracking-wide">
              ✨ ${escapeHtml(lbl('PRO සාමාජිකත්වයෙන් ඔබට ලැබෙන සියල්ල', 'Everything Included in PRO', 'PRO உறுப்பினருக்குக் கிடைக்கும் அனைத்தும்'))}
            </h2>
            <span class="text-[10px] font-extrabold bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 px-2.5 py-0.5 rounded-full">
              🔒 ${escapeHtml(lbl('Auto-Charge නැත • Prepaid', 'No Auto-Charge • Prepaid', 'தானியங்கி கட்டணம் இல்லை'))}
            </span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            ${proBenefits.map(b => `
              <div class="bg-slate-950/50 border border-white/10 rounded-xl px-3 py-2 flex items-start gap-2">
                <span class="text-sm shrink-0 mt-0.5">${b.icon}</span>
                <span class="text-[11px] sm:text-xs text-slate-100 font-medium leading-snug">${escapeHtml(lbl(b.si, b.en, b.ta))}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </section>

      ${showCheckoutForm ? `
        <!-- Referral Discount Box (Only for Non-Paid Users) -->
        ${!isPaidMember ? (hasDiscount ? `
          <div class="bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-400 rounded-2xl px-4 py-3 text-xs font-extrabold text-emerald-800 dark:text-emerald-300 text-center">
            🎉 ${escapeHtml(t('ref_discount_active'))}
          </div>
        ` : `
          <div class="surface-subtle rounded-2xl p-3.5 space-y-2 border-amber-400/35">
            <label for="pro-ref-code" class="block text-xs font-bold text-slate-700 dark:text-slate-200">
              🎟️ ${escapeHtml(t('ref_claim_label'))}
            </label>
            <div class="flex gap-2">
              <input id="pro-ref-code" type="text" maxlength="16" placeholder="${escapeHtml(t('ref_claim_placeholder'))}"
                class="flex-1 uppercase font-mono bg-white dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-400" />
              <button id="claim-ref-btn" onclick="submitManualReferralCode('pro-ref-code')" class="gold-gradient text-midnight-950 text-xs font-extrabold px-4 py-2 rounded-xl shadow shrink-0">
                ${escapeHtml(t('ref_claim_btn'))}
              </button>
            </div>
          </div>
        `) : ''}

        <!-- ===============================================================
             STEP 1: CHOOSE PLAN
             =============================================================== -->
        <section class="space-y-2.5">
          <div class="flex items-center gap-2">
            <span class="w-6 h-6 rounded-full gold-gradient text-midnight-950 text-xs font-extrabold flex items-center justify-center shrink-0">1</span>
            <h2 class="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
              ${escapeHtml(lbl('ඔබට ගැළපෙන සැලසුම තෝරන්න', 'Choose Your PRO Pass', 'உங்கள் PRO திட்டத்தைத் தேர்ந்தெடுக்கவும்'))}
            </h2>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <!-- 3-Month Exam Pass (Highlighted First on Mobile for Best Value) -->
            <button type="button" onclick="setSelectedPlanType('3month')"
              class="action-tile text-left rounded-2xl p-4 border-2 relative transition ${is3Month
                ? 'surface-card border-amber-400 gold-glow'
                : 'surface-subtle border-slate-200 dark:border-slate-700/70 opacity-90 hover:opacity-100'}">
              <span class="absolute -top-2.5 right-3 gold-gradient text-midnight-950 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow">
                🔥 ${escapeHtml(lbl('වැඩිම ඉතිරිය • Best Value', 'Best Value • Popular', 'அதிக சேமிப்பு • Best Value'))}
              </span>

              <div class="flex items-center justify-between gap-2">
                <span class="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400">
                  ${escapeHtml(lbl('3-මාසික විභාග සැලසුම • දින 90', '3-Month Exam Pass • 90 Days', '3-மாத தேர்வுத் திட்டம் • 90 நாட்கள்'))}
                </span>
                <span class="w-5 h-5 rounded-full border-2 flex items-center justify-center text-[10px] font-extrabold shrink-0 ${is3Month ? 'bg-amber-400 border-amber-400 text-slate-950' : 'border-slate-400 text-transparent'}">✓</span>
              </div>

              <div class="flex items-baseline gap-2 mt-1.5">
                <span class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Rs. ${threeMonthFinal.toLocaleString('en-US')}<span class="text-sm font-bold text-slate-400">/-</span></span>
                ${hasDiscount ? `<span class="text-xs line-through text-slate-400 font-bold">Rs. 2,200</span>` : `<span class="text-xs line-through text-slate-400 font-bold">Rs. 2,700</span>`}
              </div>

              <div class="mt-1.5 inline-flex items-center gap-1 bg-emerald-500/15 border border-emerald-400/35 text-emerald-700 dark:text-emerald-300 text-[11px] font-extrabold px-2 py-0.5 rounded-lg">
                ${escapeHtml(lbl(
                  `මසකට රු. ${threeMonthPerMonth}/- පමණයි • රු. ${threeMonthSavings}/- ඉතිරියක්`,
                  `Only Rs. ${threeMonthPerMonth}/mo • Save Rs. ${threeMonthSavings}/-`,
                  `மாதம் ரூ. ${threeMonthPerMonth}/- மட்டும் • ரூ. ${threeMonthSavings}/- சேமிப்பு`
                ))}
              </div>

              <div class="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-[11px]">
                <span class="text-slate-600 dark:text-slate-300 font-semibold">${escapeHtml(lbl('සියලුම පාඩම් + Past & Model Papers', 'All Lessons + Past & Model Papers', 'அனைத்து பாடங்கள் & வினாத்தாள்கள்'))}</span>
                ${is3Month ? `<span class="font-extrabold text-amber-700 dark:text-amber-300 shrink-0">${escapeHtml(lbl('තෝරාගෙන ඇත ✓', 'Selected ✓', 'தேர்வு ✓'))}</span>` : ''}
              </div>
            </button>

            <!-- Monthly Pass -->
            <button type="button" onclick="setSelectedPlanType('monthly')"
              class="action-tile text-left rounded-2xl p-4 border-2 transition ${!is3Month
                ? 'surface-card border-amber-400 gold-glow'
                : 'surface-subtle border-slate-200 dark:border-slate-700/70 opacity-90 hover:opacity-100'}">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[11px] font-extrabold text-slate-500 dark:text-slate-300">
                  ${escapeHtml(lbl('මාසික සැලසුම • දින 30', 'Monthly Pass • 30 Days', 'மாதாந்திரத் திட்டம் • 30 நாட்கள்'))}
                </span>
                <span class="w-5 h-5 rounded-full border-2 flex items-center justify-center text-[10px] font-extrabold shrink-0 ${!is3Month ? 'bg-amber-400 border-amber-400 text-slate-950' : 'border-slate-400 text-transparent'}">✓</span>
              </div>

              <div class="flex items-baseline gap-2 mt-1.5">
                <span class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Rs. ${monthlyFinal.toLocaleString('en-US')}<span class="text-sm font-bold text-slate-400">/-</span></span>
                ${hasDiscount ? `<span class="text-xs line-through text-slate-400 font-bold">Rs. 900</span>` : ''}
              </div>

              <div class="mt-1.5 inline-flex items-center gap-1 bg-sky-500/15 border border-sky-400/30 text-sky-800 dark:text-sky-300 text-[11px] font-extrabold px-2 py-0.5 rounded-lg">
                ${escapeHtml(lbl(
                  `දිනකට රු. ${monthlyPerDay}/- කට අඩුයි • ඉක්මන් විභාග පුහුණුවට`,
                  `Less than Rs. ${monthlyPerDay}/day • Fast Exam Sprint`,
                  `நாளுக்கு ரூ. ${monthlyPerDay}/- மட்டுமே`
                ))}
              </div>

              <div class="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-[11px]">
                <span class="text-slate-600 dark:text-slate-300 font-semibold">${escapeHtml(lbl('සියලුම PRO අංග දින 30කට සම්පූර්ණයි', 'Full PRO access for 30 days', '30 நாட்களுக்கு முழு PRO அணுகல்'))}</span>
                ${!is3Month ? `<span class="font-extrabold text-amber-700 dark:text-amber-300 shrink-0">${escapeHtml(lbl('තෝරාගෙන ඇත ✓', 'Selected ✓', 'தேர்வு ✓'))}</span>` : ''}
              </div>
            </button>
          </div>
        </section>

        <!-- Payment Method Switcher -->
        <div class="grid grid-cols-2 gap-1.5 bg-slate-200 dark:bg-midnight-950 p-1 rounded-2xl border border-slate-300/60 dark:border-slate-800">
          <button type="button" onclick="setSelectedPayMethod('bank')"
            class="py-2.5 rounded-xl text-xs font-extrabold transition ${uiState.selectedPayMethod === 'bank' ? 'gold-gradient text-midnight-950 shadow-sm' : 'text-slate-600 dark:text-slate-400'}">
            🏦 ${escapeHtml(lbl('බැංකු තැන්පතු / Online Transfer', 'Bank / Online Transfer', 'வங்கிப் பரிமாற்றம்'))}
          </button>
          <button type="button" onclick="setSelectedPayMethod('payhere')"
            class="py-2.5 rounded-xl text-xs font-extrabold transition ${uiState.selectedPayMethod === 'payhere' ? 'gold-gradient text-midnight-950 shadow-sm' : 'text-slate-600 dark:text-slate-400'}">
            💬 ${escapeHtml(lbl('WhatsApp / ක්ෂණික සහාය', 'WhatsApp / Instant Help', 'WhatsApp உதவி'))}
          </button>
        </div>

        ${uiState.selectedPayMethod === 'payhere' ? `
          <div class="surface-card rounded-2xl p-5 text-center space-y-3.5">
            <div class="text-3xl">💬</div>
            <div class="space-y-1">
              <div class="text-sm font-extrabold text-slate-900 dark:text-white">
                ${escapeHtml(lbl('WhatsApp හරහා ක්ෂණිකව PRO සක්‍රීය කරගන්න', 'Activate PRO Instantly via WhatsApp', 'WhatsApp மூலம் உடனடியாக PRO பெறுங்கள்'))}
              </div>
              <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">${escapeHtml(t('payhere_note'))}</p>
            </div>
            <div class="inline-block bg-amber-500/15 border border-amber-400/40 rounded-xl px-4 py-2 text-lg font-extrabold text-amber-800 dark:text-gold-400">
              ${priceStr} • ${escapeHtml(durationLabel)}
            </div>
            <a href="${waSupportUrl}" target="_blank" rel="noopener noreferrer"
              class="block w-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm py-3.5 rounded-xl shadow-lg transition">
              ${escapeHtml(t('wa_instant_btn'))}
            </a>
          </div>
        ` : `
          <!-- ===============================================================
               STEP 2: BANK TRANSFER DETAILS
               =============================================================== -->
          <section class="surface-card rounded-2xl p-4 space-y-3.5">
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <div class="flex items-center gap-2">
                <span class="w-6 h-6 rounded-full gold-gradient text-midnight-950 text-xs font-extrabold flex items-center justify-center shrink-0">2</span>
                <h2 class="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                  ${escapeHtml(lbl('පහත ගිණුමකට මුදල් තැන්පත් කරන්න', 'Transfer to Any Bank Account Below', 'கீழே உள்ள வங்கிக் கணக்கிற்குச் செலுத்தவும்'))}
                </h2>
              </div>
              <span class="text-xs font-extrabold bg-amber-500/20 border border-amber-400/45 text-amber-800 dark:text-amber-300 px-2.5 py-1 rounded-lg">
                ${priceStr}
              </span>
            </div>

            <!-- Account Holder Highlight Pill -->
            <div class="bg-slate-100 dark:bg-midnight-950/90 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
              <div class="min-w-0">
                <span class="text-slate-500 dark:text-slate-400">${escapeHtml(lbl('ගිණුම් හිමියාගේ නම:', 'Account Holder:', 'கணக்கு உரிமையாளர்:'))}</span>
                <strong class="text-slate-900 dark:text-white ml-1">I.A. Kandamby</strong>
              </div>
              <button type="button" onclick="copyText('I.A. Kandamby', 'Account Name')"
                class="text-[11px] font-bold text-amber-700 dark:text-gold-400 hover:underline shrink-0">
                📋 ${escapeHtml(t('copy'))}
              </button>
            </div>

            <!-- 4 Bank Accounts Grid -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              ${BANK_ACCOUNTS.map(b => `
                <div class="bg-slate-50 dark:bg-midnight-950/90 border border-slate-200 dark:border-slate-700/80 rounded-xl p-3 flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-xs font-bold text-slate-900 dark:text-white truncate">${escapeHtml(b.bank)}</div>
                    <div class="text-xs sm:text-sm font-mono font-extrabold text-amber-700 dark:text-gold-400 tracking-wide mt-0.5">${escapeHtml(b.acc)}</div>
                  </div>
                  <button type="button" onclick="copyText('${b.acc}', '${b.bank.replace(/'/g, "\\'")}')"
                    class="bg-white dark:bg-midnight-800 hover:border-amber-500 border border-slate-300 dark:border-slate-600 text-[11px] font-extrabold text-slate-700 dark:text-slate-200 px-3 py-1.5 rounded-lg shrink-0 transition">
                    📋 ${escapeHtml(t('copy'))}
                  </button>
                </div>
              `).join('')}
            </div>

            <p class="text-[11px] text-slate-500 dark:text-slate-400">
              💡 ${escapeHtml(lbl(
                'Online Banking Transfer, Frimi / Genie / ComBank Digital, CDM මැෂිම හෝ බැංකු ශාඛා තැන්පතු සියල්ල වලංගු වේ.',
                'Online Banking, Mobile Banking apps, CDM deposits, or over-the-counter slips are all accepted.',
                'ஆன்லைன் வங்கிப் பரிமாற்றம், CDM அல்லது வங்கி ரசீது அனைத்தும் ஏற்றுக்கொள்ளப்படும்.'
              ))}
            </p>
          </section>

          <!-- ===============================================================
               STEP 3: VISUAL RECEIPT UPLOAD DROPZONE + ONE-TAP SUBMIT
               =============================================================== -->
          <section class="surface-card rounded-2xl p-4 space-y-3.5 border-amber-400/35">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <span class="w-6 h-6 rounded-full gold-gradient text-midnight-950 text-xs font-extrabold flex items-center justify-center shrink-0">3</span>
                <h2 class="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                  ${escapeHtml(lbl('රිසිට්පත හෝ Screenshot එක උඩුගත කරන්න', 'Upload Receipt or Transfer Screenshot', 'ரசீது அல்லது Screenshot பதிவேற்றவும்'))}
                </h2>
              </div>
            </div>

            <!-- Hidden Native Input Triggered by Clean Visual Dropzone -->
            <input id="slip-file-input" type="file" accept="image/jpeg,image/png,image/webp" onchange="handleSlipFileChange(event)" class="hidden" />

            ${hasSlipSelected ? `
              <!-- Selected Receipt Live Preview Card -->
              <div class="rounded-2xl border-2 border-emerald-500/70 bg-emerald-50/60 dark:bg-emerald-950/35 p-3 space-y-2.5">
                <div
