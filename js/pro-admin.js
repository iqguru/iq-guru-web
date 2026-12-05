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
    `Hello IQ Guru! PRO Pass (${priceStr} - ${is3Month ? '90 Days' : '30 Days'}) | Email: ${appState.user.email || appState.user.nickname}`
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

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch">
            <!-- 3-Month Exam Pass -->
            <button type="button" onclick="setSelectedPlanType('3month')"
              class="action-tile h-full flex flex-col justify-between text-left rounded-2xl p-4 pt-5 border-2 relative transition ${is3Month
                ? 'surface-card border-amber-400 gold-glow'
                : 'surface-subtle border-slate-200 dark:border-slate-700/70 opacity-90 hover:opacity-100'}">
              <span class="absolute -top-2.5 right-3 gold-gradient text-midnight-950 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow">
                🔥 ${escapeHtml(lbl('වැඩිම ඉතිරිය • Best Value', 'Best Value • Popular', 'அதிக சேமிப்பு • Best Value'))}
              </span>

              <div class="space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400">
                    ${escapeHtml(lbl('3-මාසික විභාග සැලසුම • දින 90', '3-Month Exam Pass • 90 Days', '3-மாத தேர்வுத் திட்டம் • 90 நாட்கள்'))}
                  </span>
                  <span class="w-5 h-5 rounded-full border-2 flex items-center justify-center text-[10px] font-extrabold shrink-0 ${is3Month ? 'bg-amber-400 border-amber-400 text-slate-950' : 'border-slate-400 text-transparent'}">✓</span>
                </div>

                <div class="flex items-baseline gap-2">
                  <span class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Rs. ${threeMonthFinal.toLocaleString('en-US')}<span class="text-sm font-bold text-slate-400">/-</span></span>
                  ${hasDiscount ? `<span class="text-xs line-through text-slate-400 font-bold">Rs. 2,200</span>` : `<span class="text-xs line-through text-slate-400 font-bold">Rs. 2,700</span>`}
                </div>

                <div class="inline-block bg-emerald-500/15 border border-emerald-400/35 text-emerald-700 dark:text-emerald-300 text-[11px] font-extrabold px-2.5 py-1 rounded-lg leading-snug">
                  ${escapeHtml(lbl(
                    `මසකට රු. ${threeMonthPerMonth}/- • රු. ${threeMonthSavings}/- ඉතිරියක්`,
                    `Only Rs. ${threeMonthPerMonth}/mo • Save Rs. ${threeMonthSavings}/-`,
                    `மாதம் ரூ. ${threeMonthPerMonth}/- • ரூ. ${threeMonthSavings}/- சேமிப்பு`
                  ))}
                </div>

                <p class="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pt-0.5">
                  ${escapeHtml(lbl('සියලුම විෂය පාඩම්, Past Papers සහ ආදර්ශ පත්‍ර දින 90කට පූර්ණව.', 'Full access to all Lessons, Past Papers & Model Papers for 90 days.', '90 நாட்களுக்கு அனைத்து பாடங்கள் & வினாத்தாள்களும்.'))}
                </p>
              </div>

              <div class="mt-3.5 pt-2.5 border-t border-slate-200 dark:border-slate-700/60">
                <div class="w-full py-1.5 rounded-xl text-center text-[11px] font-extrabold transition ${is3Month
                  ? 'bg-amber-400/20 border border-amber-400/60 text-amber-800 dark:text-amber-300'
                  : 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300'}">
                  ${is3Month
                    ? `✓ ${escapeHtml(lbl('තෝරාගත් සැලසුම', 'Selected Plan', 'தேர்ந்தெடுத்த திட்டம்'))}`
                    : `${escapeHtml(lbl('මෙම සැලසුම තෝරන්න →', 'Select This Plan →', 'இதைத் தேர்ந்தெடு →'))}`}
                </div>
              </div>
            </button>

            <!-- Monthly Pass -->
            <button type="button" onclick="setSelectedPlanType('monthly')"
              class="action-tile h-full flex flex-col justify-between text-left rounded-2xl p-4 pt-5 border-2 transition ${!is3Month
                ? 'surface-card border-amber-400 gold-glow'
                : 'surface-subtle border-slate-200 dark:border-slate-700/70 opacity-90 hover:opacity-100'}">
              <div class="space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[11px] font-extrabold text-slate-500 dark:text-slate-300">
                    ${escapeHtml(lbl('මාසික සැලසුම • දින 30', 'Monthly Pass • 30 Days', 'மாதாந்திரத் திட்டம் • 30 நாட்கள்'))}
                  </span>
                  <span class="w-5 h-5 rounded-full border-2 flex items-center justify-center text-[10px] font-extrabold shrink-0 ${!is3Month ? 'bg-amber-400 border-amber-400 text-slate-950' : 'border-slate-400 text-transparent'}">✓</span>
                </div>

                <div class="flex items-baseline gap-2">
                  <span class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Rs. ${monthlyFinal.toLocaleString('en-US')}<span class="text-sm font-bold text-slate-400">/-</span></span>
                  ${hasDiscount ? `<span class="text-xs line-through text-slate-400 font-bold">Rs. 900</span>` : ''}
                </div>

                <div class="inline-block bg-sky-500/15 border border-sky-400/30 text-sky-800 dark:text-sky-300 text-[11px] font-extrabold px-2.5 py-1 rounded-lg leading-snug">
                  ${escapeHtml(lbl(
                    `දිනකට රු. ${monthlyPerDay}/- පමණයි • ඉක්මන් පුහුණුවට`,
                    `Only Rs. ${monthlyPerDay}/day • Fast Exam Sprint`,
                    `நாளுக்கு ரூ. ${monthlyPerDay}/- மட்டுமே`
                  ))}
                </div>

                <p class="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pt-0.5">
                  ${escapeHtml(lbl('සියලුම PRO පාඩම්, Past Papers සහ ආදර්ශ පත්‍ර දින 30කට.', 'Full PRO access to all Lessons & Papers for 30 days.', '30 நாட்களுக்கு முழு PRO அணுகல்.'))}
                </p>
              </div>

              <div class="mt-3.5 pt-2.5 border-t border-slate-200 dark:border-slate-700/60">
                <div class="w-full py-1.5 rounded-xl text-center text-[11px] font-extrabold transition ${!is3Month
                  ? 'bg-amber-400/20 border border-amber-400/60 text-amber-800 dark:text-amber-300'
                  : 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300'}">
                  ${!is3Month
                    ? `✓ ${escapeHtml(lbl('තෝරාගත් සැලසුම', 'Selected Plan', 'தேர்ந்தெடுத்த திட்டம்'))}`
                    : `${escapeHtml(lbl('මෙම සැලසුම තෝරන්න →', 'Select This Plan →', 'இதைத் தேர்ந்தெடு →'))}`}
                </div>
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
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="text-base shrink-0">✅</span>
                    <div class="min-w-0">
                      <div class="text-xs font-extrabold text-emerald-900 dark:text-emerald-300 truncate">${escapeHtml(slipName)}</div>
                      <div class="text-[10px] text-emerald-700 dark:text-emerald-200/80">${escapeHtml(slipSize)} • ${escapeHtml(lbl('යොමු කිරීමට සූදානම්', 'Ready to submit', 'சமர்ப்பிக்கத் தயார்'))}</div>
                    </div>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <label for="slip-file-input"
                      class="cursor-pointer px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-amber-400 transition">
                      🔄 ${escapeHtml(lbl('වෙනස්', 'Change', 'மாற்று'))}
                    </label>
                    <button type="button" onclick="clearSelectedSlip()"
                      class="px-2.5 py-1.5 rounded-lg bg-red-500/15 border border-red-400/40 text-[11px] font-bold text-red-700 dark:text-red-300 hover:bg-red-500/25 transition">
                      ✕
                    </button>
                  </div>
                </div>
                <div class="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-950/60">
                  <img src="${uiState.uploadedSlipPreviewUrl}" alt="Uploaded Bank Slip Preview" class="w-full max-h-56 object-contain mx-auto" />
                </div>
              </div>
            ` : `
              <!-- Click-to-Upload Dropzone Card -->
              <label for="slip-file-input"
                class="cursor-pointer block rounded-2xl border-2 border-dashed border-amber-400/60 hover:border-amber-400 bg-amber-50/40 dark:bg-midnight-950/70 hover:bg-amber-50 dark:hover:bg-midnight-800/70 p-6 text-center space-y-2 transition">
                <div class="w-12 h-12 rounded-2xl bg-amber-400/20 border border-amber-400/40 text-2xl flex items-center justify-center mx-auto">📸</div>
                <div class="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                  ${escapeHtml(lbl('මෙතැන ක්ලික් කර රිසිට්පත / Screenshot එක තෝරන්න', 'Tap here to select Bank Slip or Screenshot', 'ரசீது / Screenshot தேர்வு செய்ய இங்கே தட்டவும்'))}
                </div>
                <p class="text-[11px] text-slate-500 dark:text-slate-400">
                  ${escapeHtml(lbl('JPG / PNG / WEBP • උපරිම 5MB • මුදල සහ දිනය පැහැදිලිව පෙනිය යුතුය', 'JPG / PNG / WEBP • Max 5MB • Amount & date must be clear', 'JPG / PNG / WEBP • அதிகபட்சம் 5MB'))}
                </p>
                <span class="inline-block mt-1 px-4 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-900 dark:text-amber-300 text-xs font-extrabold">
                  📁 ${escapeHtml(lbl('ඡායාරූපය තෝරන්න', 'Browse Image', 'படத்தைத் தேர்ந்தெடு'))}
                </span>
              </label>
            `}

            <!-- Primary Submit CTA -->
            <button type="button" ${uiState.isSubmittingSlip ? 'disabled' : ''} onclick="submitLiveBankSlip()"
              class="cta-shimmer w-full gold-gradient text-midnight-950 font-extrabold text-sm py-3.5 rounded-xl shadow-lg hover:brightness-105 active:scale-[0.98] transition disabled:opacity-50">
              ${uiState.isSubmittingSlip
                ? `⏳ ${escapeHtml(t('submitting'))}`
                : `🚀 ${escapeHtml(lbl(`රිසිට්පත යොමු කර PRO සක්‍රීය කරන්න (${priceStr})`, `Submit Slip & Activate PRO (${priceStr})`, `ரசீதைச் சமர்ப்பித்து PRO பெறுக (${priceStr})`))}`}
            </button>

            <!-- Trust & Speed Reassurance + WhatsApp Fallback -->
            <div class="flex flex-col sm:flex-row items-center justify-between gap-2 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
              <span class="font-semibold text-emerald-700 dark:text-emerald-400">
                ⚡ ${escapeHtml(lbl('සාමාන්‍යයෙන් විනාඩි 10–30 ඇතුළත සක්‍රීය කෙරේ', 'Usually activated within 10–30 minutes', 'பொதுவாக 10–30 நிமிடங்களில் செயல்படுத்தப்படும்'))}
              </span>
              <a href="${waSupportUrl}" target="_blank" rel="noopener noreferrer"
                class="font-bold text-sky-700 dark:text-sky-400 hover:underline">
                💬 ${escapeHtml(lbl('ගැටලුවක්ද? WhatsApp: 070 252 9347 →', 'Need help? WhatsApp 070 252 9347 →', 'உதவி வேண்டுமா? WhatsApp →'))}
              </a>
            </div>
          </section>
        `}
      ` : ''}

      <div class="text-center pt-1">
        <button onclick="openFaqModal()"
          class="inline-flex items-center gap-2 surface-subtle hover:border-amber-400 dark:hover:border-gold-400/50 rounded-full px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 transition">
          <span>${escapeHtml(t('faq_modal_btn'))}</span>
          <span class="text-amber-600 dark:text-gold-400">→</span>
        </button>
      </div>

      ${renderAppFooter()}
    </div>
  `;
}

/*************************************************************************
 * 2. BANK SLIP UPLOAD (SERVER-ENFORCED DISCOUNT PRICING)
 *************************************************************************/
export async function handleSlipFileChange(event) {
  const file = event.target?.files?.[0];
  if (!file) return;

  if (file.size > 5 * 1024 * 1024) {
    showToast(t('slip_size_err'), 'error');
    event.target.value = '';
    return;
  }

  const isRealImage = await validateImageMagicBytes(file);
  if (!isRealImage) {
    showToast(t('slip_type_err'), 'error', 4000);
    event.target.value = '';
    return;
  }

  uiState.selectedSlipFile = file;
  if (uiState.uploadedSlipPreviewUrl) {
    URL.revokeObjectURL(uiState.uploadedSlipPreviewUrl);
  }
  uiState.uploadedSlipPreviewUrl = URL.createObjectURL(file);
  appHooks.renderApp();
}

export async function submitLiveBankSlip() {
  if (!uiState.selectedSlipFile) {
    showToast(t('slip_select_err'), 'error');
    const dropInput = document.getElementById('slip-file-input');
    if (dropInput) dropInput.click();
    return;
  }
  if (!appState.user.id || uiState.isSubmittingSlip) return;

  uiState.isSubmittingSlip = true;
  appHooks.renderApp();

  const is3m = uiState.selectedPlanType === '3month';
  const discount = hasReferralDiscount() ? 150 : 0;
  const finalAmount = (is3m ? 2200 : 900) - discount;

  const mimeExtMap = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  const ext = mimeExtMap[uiState.selectedSlipFile.type] || 'jpg';
  const storagePath = `${appState.user.id}/${Date.now()}_slip.${ext}`;

  try {
    const { error: uploadErr } = await sb.storage
      .from('bank-slips')
      .upload(storagePath, uiState.selectedSlipFile, {
        contentType: uiState.selectedSlipFile.type,
        upsert: false
      });
    if (uploadErr) throw uploadErr;

    const { error: dbErr } = await sb.from('payment_slips').insert({
      user_id: appState.user.id,
      plan_type: is3m ? '3month_2200' : 'monthly_900',
      amount_lkr: finalAmount,
      discount_lkr: discount,
      duration_days: is3m ? 90 : 30,
      payment_method: 'bank_slip',
      slip_storage_path: storagePath,
      status: 'pending'
    });

    if (dbErr) {
      sb.storage.from('bank-slips').remove([storagePath]).catch(() => {});
      throw dbErr;
    }

    appState.user.plan = 'pending';
    showRenewCheckout = false;
    uiState.selectedSlipFile = null;
    if (uiState.uploadedSlipPreviewUrl) {
      URL.revokeObjectURL(uiState.uploadedSlipPreviewUrl);
      uiState.uploadedSlipPreviewUrl = null;
    }
    showToast(t('slip_uploaded_ok'), 'gold', 5000);
  } catch (err) {
    console.error('Slip submit error:', err);
    showToast('Upload failed: ' + (err.message || 'Try again'), 'error', 4500);
  } finally {
    uiState.isSubmittingSlip = false;
    appHooks.renderApp();
  }
}

/*************************************************************************
 * 3. LIVE ADMIN CONTROL PANEL (SLIPS + DISCOUNT BADGE + FEEDBACKS + CSV)
 *************************************************************************/
export async function fetchAdminData(includeSignedUrls = true) {
  if (appState.user.role !== 'admin') return;

  try {
    const [slipsRes, totalRes, proRes, fbRes] = await Promise.all([
      sb.from('payment_slips')
        .select('*, profiles:user_id(nickname, phone, referred_by)')
        .eq('status', 'pending')
        .order('created_at', { ascending: false }),
      sb.from('profiles').select('id', { count: 'exact', head: true }),
      sb.from('profiles').select('id', { count: 'exact', head: true }).eq('plan_status', 'pro'),
      sb.from('feedbacks')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(40)
    ]);

    appState.adminStats = {
      totalUsers: totalRes.count || 0,
      activePro: proRes.count || 0
    };

    appState.adminFeedbacks = fbRes.data || [];

    const rawSlips = slipsRes.data || [];
    if (includeSignedUrls) {
      appState.adminSlips = await Promise.all(rawSlips.map(async s => {
        let signedUrl = 'https://placehold.co/480x220/0B132B/F5C542?text=Bank+Slip';
        if (s.slip_storage_path) {
          const { data: urlData } = await sb.storage
            .from('bank-slips')
            .createSignedUrl(s.slip_storage_path, 3600);
          const safeSigned = validateSafeUrl(urlData?.signedUrl, {
            allowExternalHosts: [SUPABASE_HOST]
          });
          if (safeSigned) signedUrl = safeSigned;
        }
        return { ...s, signedUrl };
      }));
    } else {
      appState.adminSlips = rawSlips;
    }

    appHooks.updateHeaderUI();
  } catch (err) {
    console.error('Admin fetch error:', err);
  }
}

export function setAdminTab(tab) {
  uiState.adminActiveTab = ['slips', 'feedbacks', 'csv'].includes(tab) ? tab : 'slips';
  renderAdminModalBody();
}

export async function openAdminModal() {
  if (appState.user.role !== 'admin') {
    showToast('Admin access only.', 'error');
    return;
  }

  openModal(`
    <div class="p-6 text-center">
      <div class="text-sm font-bold text-slate-600 dark:text-slate-300">Loading Admin Panel...</div>
    </div>
  `);

  await fetchAdminData(true);
  renderAdminModalBody();
}

function renderAdminModalBody() {
  const pending = appState.adminSlips || [];
  const feedbacks = appState.adminFeedbacks || [];
  const newFbCount = feedbacks.filter(f => f.status === 'new').length;
  const tab = uiState.adminActiveTab || 'slips';
  const utm = getUtmData();

  openModal(`
    <div class="p-5 flex flex-col max-h-[88vh]">
      <div class="flex items-center justify-between mb-3 shrink-0">
        <div>
          <h3 class="text-base font-extrabold text-amber-700 dark:text-gold-400">🛡️ IQ Guru Live Admin Panel</h3>
          <p class="text-[11px] text-slate-500 dark:text-slate-400">Slips • Feedbacks Inbox • Bulk CSV</p>
        </div>
        <button onclick="closeModal()" aria-label="${escapeHtml(t('close'))}" class="text-slate-400 hover:text-slate-900 dark:hover:text-white text-lg">✕</button>
      </div>

      <div class="grid grid-cols-3 gap-2 mb-3 shrink-0">
        <div class="surface-subtle rounded-xl p-2 text-center">
          <div class="text-base font-extrabold text-slate-900 dark:text-white">${appState.adminStats.totalUsers}</div>
          <div class="text-[10px] text-slate-500 dark:text-slate-400">Users</div>
        </div>
        <div class="surface-subtle border-amber-400/50 rounded-xl p-2 text-center">
          <div class="text-base font-extrabold text-amber-600 dark:text-amber-400">${pending.length}</div>
          <div class="text-[10px] text-slate-500 dark:text-slate-400">Pending Slips</div>
        </div>
        <div class="surface-subtle border-emerald-400/50 rounded-xl p-2 text-center">
          <div class="text-base font-extrabold text-emerald-600 dark:text-emerald-400">${appState.adminStats.activePro}</div>
          <div class="text-[10px] text-slate-500 dark:text-slate-400">Active PRO</div>
        </div>
      </div>

      <div class="grid grid-cols-3 gap-1 bg-slate-200 dark:bg-midnight-950 p-1 rounded-xl mb-3 shrink-0 text-[11px] font-extrabold">
        <button onclick="setAdminTab('slips')" class="py-1.5 rounded-lg transition ${tab === 'slips' ? 'gold-gradient text-midnight-950' : 'text-slate-600 dark:text-slate-400'}">
          🏦 Slips (${pending.length})
        </button>
        <button onclick="setAdminTab('feedbacks')" class="py-1.5 rounded-lg transition ${tab === 'feedbacks' ? 'gold-gradient text-midnight-950' : 'text-slate-600 dark:text-slate-400'}">
          💬 Feedback (${newFbCount})
        </button>
        <button onclick="setAdminTab('csv')" class="py-1.5 rounded-lg transition ${tab === 'csv' ? 'gold-gradient text-midnight-950' : 'text-slate-600 dark:text-slate-400'}">
          📊 CSV Upload
        </button>
      </div>

      <div class="overflow-y-auto space-y-3 pr-1 flex-1">
        ${tab === 'slips' ? `
          ${pending.length === 0 ? `
            <div class="surface-subtle rounded-xl p-5 text-center text-xs text-slate-500 dark:text-slate-400">
              No pending bank slips to review.
            </div>
          ` : pending.map(s => {
            const prof = s.profiles || {};
            const disc = Number(s.discount_lkr) || 0;
            const expectedAmt = Number(s.amount_lkr) || (s.plan_type === '3month_2200' ? 2200 : 900);
            const planLabel = s.plan_type === '3month_2200' ? '3-Month' : 'Monthly';
            const timeStr = new Date(s.created_at).toLocaleString('en-LK');
            const safeSlipId = escapeHtml(s.id);
            return `
              <div class="surface-subtle border-amber-400/40 rounded-2xl p-3 space-y-2">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-extrabold text-slate-900 dark:text-white">${escapeHtml(prof.nickname || 'User')}</span>
                  <span class="text-[10px] text-slate-500 dark:text-slate-400">${escapeHtml(timeStr)}</span>
                </div>
                <div class="text-[11px] text-slate-600 dark:text-slate-300">
                  ${escapeHtml(prof.phone || 'No phone')} • <strong class="text-amber-700 dark:text-gold-400">${planLabel}: Rs. ${expectedAmt.toLocaleString('en-US')}/-</strong>
                </div>
                ${disc > 0 ? `
                  <div class="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-400/50 rounded-lg px-2.5 py-1.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                    🎟️ Referral Discount Applied (-Rs. ${disc}) • Approve grants +5 PRO days to Inviter
                  </div>
                ` : ''}
                <a href="${escapeHtml(s.signedUrl)}" target="_blank" rel="noopener noreferrer" title="Open Full Image">
                  <img src="${escapeHtml(s.signedUrl)}" alt="Bank Slip" class="w-full h-32 object-cover rounded-xl border border-slate-300 dark:border-slate-700" />
                </a>
                <div class="grid grid-cols-3 gap-1.5">
                  <button onclick="adminHandleLiveSlip('${safeSlipId}', 'approve', 30)" class="bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold py-2 rounded-lg">Approve 30d<br>(Rs. ${900 - disc})</button>
                  <button onclick="adminHandleLiveSlip('${safeSlipId}', 'approve', 90)" class="gold-gradient text-midnight-950 text-[10px] font-extrabold py-2 rounded-lg">Approve 90d<br>(Rs. ${2200 - disc})</button>
                  <button onclick="adminHandleLiveSlip('${safeSlipId}', 'reject', 0)" class="bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold py-2 rounded-lg">Reject</button>
                </div>
              </div>
            `;
          }).join('')}
        ` : tab === 'feedbacks' ? `
          ${feedbacks.length === 0 ? `
            <div class="surface-subtle rounded-xl p-5 text-center text-xs text-slate-500 dark:text-slate-400">
              No student feedbacks yet.
            </div>
          ` : feedbacks.map(fb => {
            const safeFbId = escapeHtml(fb.id);
            const isResolved = fb.status === 'resolved';
            const stars = '★'.repeat(Math.min(5, Math.max(1, Number(fb.rating) || 5)));
            const timeStr = new Date(fb.created_at).toLocaleString('en-LK');
            return `
              <div class="surface-subtle rounded-2xl p-3 space-y-1.5 ${isResolved ? 'opacity-65' : 'border-amber-400/40'}">
                <div class="flex items-center justify-between gap-2 text-xs">
                  <span class="font-extrabold text-slate-900 dark:text-white truncate">${escapeHtml(fb.nickname || 'Student')}</span>
                  <span class="text-amber-500 text-xs shrink-0">${stars}</span>
                </div>
                <div class="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                  <span class="uppercase font-bold">${escapeHtml(fb.category || 'suggestion')}</span>
                  <span>${escapeHtml(timeStr)}</span>
                </div>
                ${fb.context_ref ? `<div class="text-[10px] font-bold text-red-600 dark:text-red-400">🚩 ${escapeHtml(fb.context_ref)}</div>` : ''}
                <p class="text-xs text-slate-700 dark:text-slate-200 leading-relaxed bg-white dark:bg-midnight-950/70 p-2 rounded-lg">${escapeHtml(fb.message)}</p>
                <div class="flex items-center justify-end gap-2 pt-1">
                  ${!isResolved ? `
                    <button onclick="adminUpdateFeedbackStatus('${safeFbId}', 'resolved')" class="bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold px-2.5 py-1 rounded-lg">
                      ✓ Mark Resolved
                    </button>
                  ` : `<span class="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">✓ Resolved</span>`}
                </div>
              </div>
            `;
          }).join('')}
        ` : `
          <div class="bg-sky-50 dark:bg-midnight-800 border border-sky-200 dark:border-sky-500/30 rounded-2xl p-3 text-xs">
            <div class="font-extrabold text-sky-800 dark:text-sky-300 mb-1">📡 Session UTM Source</div>
            <div class="grid grid-cols-2 gap-1 text-[11px] text-slate-700 dark:text-slate-300">
              <div><strong>source:</strong> ${escapeHtml(utm.source)}</div>
              <div><strong>campaign:</strong> ${escapeHtml(utm.campaign)}</div>
            </div>
          </div>

          <div class="surface-subtle rounded-2xl p-3.5 space-y-2.5">
            <h4 class="text-xs font-extrabold text-slate-900 dark:text-white">📊 Bulk CSV Question Upload (Live DB)</h4>
            <p class="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Upload questions directly into Supabase <code>questions</code> table using the Sample CSV template.
            </p>
            <div class="grid grid-cols-2 gap-2">
              <button onclick="downloadSampleCsv()" class="bg-white dark:bg-midnight-950 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 text-[11px] font-bold py-2.5 rounded-xl">⬇ Sample CSV</button>
              <label class="cursor-pointer text-center bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold py-2.5 rounded-xl">
                ⬆ Upload CSV
                <input type="file" accept=".csv,text/csv" onchange="handleLiveCsvUpload(event)" class="hidden" />
              </label>
            </div>
          </div>
        `}
      </div>
    </div>
  `);
}

export async function adminHandleLiveSlip(slipId, action, days) {
  if (appState.user.role !== 'admin') return;

  try {
    if (action === 'approve') {
      const { data, error } = await sb.rpc('admin_approve_slip', { p_slip_id: slipId, p_days: days });
      if (error) throw error;
      const bonusMsg = data?.rewarded_inviter
        ? ` (+5d awarded to ${data.rewarded_inviter}!)`
        : '';
      showToast(`👑 PRO (${days}d) Activated!${bonusMsg}`, 'gold', 4500);
    } else {
      const { error } = await sb.rpc('admin_reject_slip', { p_slip_id: slipId });
      if (error) throw error;
      showToast('Slip rejected.', 'info');
    }
    await fetchAdminData(true);
    renderAdminModalBody();
    appHooks.renderApp();
  } catch (err) {
    console.error('Admin RPC error:', err);
    showToast('Error: ' + (err.message || 'Try again'), 'error');
  }
}

export async function adminUpdateFeedbackStatus(fbId, status) {
  if (appState.user.role !== 'admin') return;

  try {
    const { error } = await sb
      .from('feedbacks')
      .update({ status })
      .eq('id', fbId);
    if (error) throw error;

    showToast('Feedback updated! ✓', 'success', 2000);
    await fetchAdminData(true);
    renderAdminModalBody();
  } catch (err) {
    console.error('Feedback status update error:', err);
    showToast('Update failed: ' + (err.message || 'Try again'), 'error');
  }
}

/*************************************************************************
 * 4. BULK CSV TEMPLATE & SANITIZED QUESTION UPLOAD
 *************************************************************************/
export function downloadSampleCsv() {
  const csv = '\uFEFFtopic_id,question_si,option_a,option_b,option_c,option_d,correct_option,explanation_si,is_free\nnumber_series,"2, 4, 8, 16, ?",24,30,32,36,2,"සෑම සංඛ්‍යාවක්ම 2න් ගුණ කරන්න.",TRUE\n';
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'iq_guru_questions_template.csv';
  a.click();
  URL.revokeObjectURL(url);
  showToast('Sample CSV downloaded!', 'success');
}

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

export async function handleLiveCsvUpload(event) {
  if (appState.user.role !== 'admin') return;
  const file = event.target?.files?.[0];
  if (!file) return;

  if (file.size > 2 * 1024 * 1024) {
    showToast('CSV must be smaller than 2MB.', 'error');
    event.target.value = '';
    return;
  }

  try {
    const rawText = (await file.text()).replace(/^\uFEFF/, '');
    const lines = rawText.split(/\r?\n/).filter(l => l.trim().length > 0);
    if (lines.length < 2) throw new Error('CSV has no rows.');

    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]).map(c => sanitizeCsvCell(c));
      if (cols.length >= 8 && cols[0] && cols[1]) {
        rows.push({
          topic_id: cols[0],
          question_si: cols[1],
          option_a: cols[2],
          option_b: cols[3],
          option_c: cols[4],
          option_d: cols[5],
          correct_option: Math.min(3, Math.max(0, parseInt(cols[6], 10) || 0)),
          explanation_si: cols[7],
          is_free: (cols[8] || '').toUpperCase() === 'TRUE'
        });
      }
    }

    if (rows.length === 0) throw new Error('No valid rows found.');

    const { error } = await sb.from('questions').insert(rows);
    if (error) throw error;

    showToast(`✅ ${rows.length} questions uploaded to Supabase!`, 'success', 4000);
  } catch (err) {
    console.error('CSV upload error:', err);
    showToast('CSV Upload Error: ' + (err.message || 'Check format'), 'error', 4500);
  } finally {
    event.target.value = '';
  }
}
