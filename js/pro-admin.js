/*************************************************************************
 * IQ Guru (IQ ගුරු) — Trilingual PRO Plans, Rs. 150 Referral Discount,
 *                     Bank Slip Upload & Admin Panel (Slips + Feedbacks + CSV)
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
import { t } from './i18n.js';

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

/*************************************************************************
 * 1. TRILINGUAL PRO SUBSCRIPTION VIEW (WITH RS. 150 REFERRAL DISCOUNT)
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

  const is3Month = uiState.selectedPlanType === '3month';
  const finalAmount = is3Month ? threeMonthFinal : monthlyFinal;
  const priceStr = `Rs. ${finalAmount.toLocaleString('en-US')}/-`;

  const expiryLabel = appState.user.planExpiresAt
    ? ` • ${t('valid_until')}: ${new Date(appState.user.planExpiresAt).toLocaleDateString('en-LK')}`
    : '';

  return `
    <div class="p-4 sm:p-5 space-y-4 animate-fade-up">
      <!-- PRO Expiry Reminder Banner (Visible <= 7 days before expiry) -->
      ${renderProExpiryBanner()}

      <div class="flex items-start justify-between gap-2">
        <div>
          <h1 class="text-xl font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('pro_title'))}</h1>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">${escapeHtml(t('pro_sub'))}</p>
        </div>
        <button onclick="openFaqModal()"
          class="surface-subtle hover:border-amber-400 dark:hover:border-gold-400/50 text-[11px] font-bold text-amber-700 dark:text-gold-400 px-3 py-1.5 rounded-xl shrink-0 transition">
          ❓ FAQ
        </button>
      </div>

      ${isPro ? `
        <div class="bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-400 rounded-2xl p-4 text-center">
          <div class="text-3xl mb-1">🎉</div>
          <div class="text-sm font-extrabold text-emerald-800 dark:text-emerald-300">${escapeHtml(t('pro_active_msg'))}</div>
          <div class="text-xs text-emerald-700 dark:text-emerald-100 mt-1">${escapeHtml(appState.user.planLabel)}${escapeHtml(expiryLabel)}</div>
        </div>
      ` : isPending ? `
        <div class="bg-amber-50 dark:bg-amber-950/70 border border-amber-400 rounded-2xl p-4 text-center">
          <div class="text-3xl mb-1">⏳</div>
          <div class="text-sm font-extrabold text-amber-800 dark:text-amber-300">${escapeHtml(t('slip_pending_msg'))}</div>
          <p class="text-xs text-amber-700 dark:text-amber-100 mt-1">${escapeHtml(t('slip_pending_desc'))}</p>
        </div>
      ` : ''}

      <!-- Paid PRO Members ONLY: Invite Friends & Earn +5 Extra Days -->
      ${isPaidMember ? `
        <button onclick="openReferralModal()"
          class="action-tile w-full text-left bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-500/40 rounded-2xl p-3.5 flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="text-xs font-extrabold text-emerald-800 dark:text-emerald-300">${escapeHtml(t('ref_card_title'))}</div>
            <div class="text-[11px] text-emerald-700 dark:text-emerald-200/80 mt-0.5 truncate">${escapeHtml(t('ref_card_sub'))}</div>
          </div>
          <span class="shrink-0 bg-emerald-600 text-white text-[11px] font-extrabold px-3 py-1.5 rounded-xl">${escapeHtml(t('ref_card_cta'))}</span>
        </button>
      ` : hasDiscount ? `
        <!-- Active Rs. 150 Discount Banner for Referred First-Time Buyer -->
        <div class="bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-400 rounded-2xl px-4 py-3 text-xs font-extrabold text-emerald-800 dark:text-emerald-300 text-center">
          ${escapeHtml(t('ref_discount_active'))}
        </div>
      ` : `
        <!-- Apply Friend's PRO Code for Rs. 150 Discount -->
        <div class="surface-subtle rounded-2xl p-3.5 space-y-2 border-amber-400/35">
          <label for="pro-ref-code" class="block text-xs font-bold text-slate-700 dark:text-slate-200">
            🎟️ ${escapeHtml(t('ref_claim_label'))}
          </label>
          <div class="flex gap-2">
            <input id="pro-ref-code" type="text" maxlength="16" placeholder="${escapeHtml(t('ref_claim_placeholder'))}"
              class="flex-1 uppercase font-mono bg-white dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none" />
            <button id="claim-ref-btn" onclick="submitManualReferralCode('pro-ref-code')" class="gold-gradient text-midnight-950 text-xs font-extrabold px-4 py-2 rounded-xl shadow">
              ${escapeHtml(t('ref_claim_btn'))}
            </button>
          </div>
        </div>
      `}

      <!-- Plan Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button onclick="setSelectedPlanType('monthly')"
          class="action-tile text-left rounded-2xl p-4 border transition ${!is3Month ? 'surface-card border-amber-500 dark:border-gold-400 gold-glow' : 'surface-subtle'}">
          <div class="text-[10px] font-extrabold text-slate-500 dark:text-slate-400">${escapeHtml(t('monthly_pass'))}</div>
          <div class="flex items-baseline gap-2 mt-1">
            <span class="text-2xl font-extrabold text-slate-900 dark:text-white">Rs. ${monthlyFinal.toLocaleString('en-US')}<span class="text-sm font-bold text-slate-500">/-</span></span>
            ${hasDiscount ? `<span class="text-xs line-through text-slate-400 font-bold">Rs. 900</span>` : ''}
          </div>
          <ul class="text-xs text-slate-600 dark:text-slate-300 mt-3 space-y-1.5">
            <li>${escapeHtml(t('pro_feat_1'))}</li>
            <li>${escapeHtml(t('pro_feat_2'))}</li>
            <li>${escapeHtml(t('pro_feat_3'))}</li>
          </ul>
        </button>

        <button onclick="setSelectedPlanType('3month')"
          class="action-tile text-left rounded-2xl p-4 border relative transition ${is3Month ? 'surface-card border-amber-500 dark:border-gold-400 gold-glow' : 'surface-subtle'}">
          <span class="absolute -top-2.5 right-3 gold-gradient text-midnight-950 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow">${escapeHtml(t('best_value'))}</span>
          <div class="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400">${escapeHtml(t('three_month_pass'))}</div>
          <div class="flex items-baseline gap-2 mt-1">
            <span class="text-2xl font-extrabold text-slate-900 dark:text-white">Rs. ${threeMonthFinal.toLocaleString('en-US')}<span class="text-sm font-bold text-slate-500">/-</span></span>
            ${hasDiscount ? `<span class="text-xs line-through text-slate-400 font-bold">Rs. 2,200</span>` : ''}
          </div>
          <div class="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold mt-0.5">${escapeHtml(t('save_500_note'))}</div>
          <ul class="text-xs text-slate-600 dark:text-slate-300 mt-2.5 space-y-1.5">
            <li>${escapeHtml(t('pro_feat_1'))}</li>
            <li>${escapeHtml(t('pro_feat_2'))}</li>
            <li>${escapeHtml(t('pro_feat_4'))}</li>
          </ul>
        </button>
      </div>

      <div class="grid grid-cols-2 gap-1.5 bg-slate-200 dark:bg-midnight-950 p-1 rounded-2xl">
        <button onclick="setSelectedPayMethod('bank')" class="py-2.5 rounded-xl text-xs font-extrabold transition ${uiState.selectedPayMethod === 'bank' ? 'gold-gradient text-midnight-950' : 'text-slate-600 dark:text-slate-400'}">
          ${escapeHtml(t('bank_upload_tab'))}
        </button>
        <button onclick="setSelectedPayMethod('payhere')" class="py-2.5 rounded-xl text-xs font-extrabold transition ${uiState.selectedPayMethod === 'payhere' ? 'gold-gradient text-midnight-950' : 'text-slate-600 dark:text-slate-400'}">
          ${escapeHtml(t('payhere_tab'))}
        </button>
      </div>

      ${uiState.selectedPayMethod === 'payhere' ? `
        <div class="surface-card rounded-2xl p-5 text-center space-y-3">
          <div class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">${escapeHtml(t('payhere_note'))}</div>
          <div class="text-xl font-extrabold text-amber-700 dark:text-gold-400">
            ${priceStr} (${is3Month ? '90 Days' : '30 Days'})
          </div>
          <a href="https://wa.me/94702529347?text=IQ%20Guru%20PRO%20Pass%20(${encodeURIComponent(priceStr)})%20-%20Email:%20${encodeURIComponent(appState.user.email)}"
            target="_blank" rel="noopener noreferrer"
            class="block w-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm py-3 rounded-xl shadow-lg transition">
            ${escapeHtml(t('wa_instant_btn'))}
          </a>
        </div>
      ` : `
        <div class="surface-card rounded-2xl p-4 space-y-3.5">
          <div class="text-xs font-extrabold text-amber-700 dark:text-gold-400">
            ${escapeHtml(t('deposit_instruction', { price: priceStr }))}
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            ${BANK_ACCOUNTS.map(b => `
              <div class="bg-slate-50 dark:bg-midnight-950/90 border border-slate-200 dark:border-slate-700/80 rounded-xl p-2.5 flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="text-xs font-bold text-slate-900 dark:text-white truncate">${escapeHtml(b.bank)}</div>
                  <div class="text-xs font-mono font-bold text-amber-700 dark:text-gold-400">${escapeHtml(b.acc)}</div>
                </div>
                <button onclick="copyText('${b.acc}', '${b.bank.replace(/'/g, "\\'")}')" class="bg-white dark:bg-midnight-800 hover:border-amber-500 border border-slate-300 dark:border-slate-600 text-[11px] font-bold text-slate-700 dark:text-slate-200 px-2.5 py-1.5 rounded-lg shrink-0 transition">
                  ${escapeHtml(t('copy'))}
                </button>
              </div>
            `).join('')}
          </div>

          <div class="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-500/30 rounded-xl p-2.5 flex items-center justify-between gap-2">
            <div class="text-xs text-emerald-900 dark:text-emerald-200">
              <strong>WhatsApp:</strong> <span class="font-mono font-bold">070 252 9347</span>
            </div>
            <button onclick="copyText('0702529347', 'WhatsApp')" class="bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg">
              ${escapeHtml(t('copy'))}
            </button>
          </div>

          <div>
            <label for="slip-file-input" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">${escapeHtml(t('slip_file_label'))}</label>
            <input id="slip-file-input" type="file" accept="image/jpeg,image/png,image/webp" onchange="handleSlipFileChange(event)"
              class="block w-full text-xs text-slate-600 dark:text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-amber-100 dark:file:bg-midnight-700 file:text-amber-800 dark:file:text-gold-400 bg-slate-50 dark:bg-midnight-950 border border-slate-300 dark:border-slate-700 rounded-xl p-1.5" />
            ${uiState.uploadedSlipPreviewUrl ? `
              <div class="mt-2.5 rounded-xl overflow-hidden border border-amber-400/50">
                <img src="${uiState.uploadedSlipPreviewUrl}" alt="Uploaded Bank Slip" class="w-full max-h-44 object-cover" />
              </div>
            ` : ''}
          </div>

          <button ${uiState.isSubmittingSlip ? 'disabled' : ''} onclick="submitLiveBankSlip()"
            class="cta-shimmer w-full gold-gradient text-midnight-950 font-extrabold text-sm py-3 rounded-xl shadow-md hover:brightness-105 active:scale-[0.98] transition disabled:opacity-50">
            ${uiState.isSubmittingSlip ? escapeHtml(t('submitting')) : `${escapeHtml(t('submit_slip_btn'))} (${priceStr})`}
          </button>
        </div>
      `}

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
