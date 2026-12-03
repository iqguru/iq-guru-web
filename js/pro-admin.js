/*************************************************************************
 * IQ Guru (IQ ගුරු) — PRO Subscriptions, Expiry Reminder, Bank Slip Upload,
 *                     Live Admin Control Panel & Bulk CSV Upload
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
  renderProExpiryBanner,
  showToast,
  openModal,
  closeModal,
  renderAppFooter
} from './state-utils.js';

/*************************************************************************
 * 1. PRO SUBSCRIPTION SELECTION & VIEW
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
  const is3Month = uiState.selectedPlanType === '3month';
  const priceStr = is3Month ? 'රු. 2,200/-' : 'රු. 900/-';
  const expiryLabel = appState.user.planExpiresAt
    ? ` • වලංගු දිනය: ${new Date(appState.user.planExpiresAt).toLocaleDateString('si-LK')}`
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
          <p class="text-xs text-amber-700 dark:text-amber-100 mt-1">Admin මගින් පරීක්ෂා කළ සැණින් PRO සක්‍රිය වේ (විනාඩි 15 – පැය 1). WhatsApp: 070 252 9347.</p>
        </div>
      ` : ''}

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button onclick="setSelectedPlanType('monthly')"
          class="action-tile text-left rounded-2xl p-4 border transition ${!is3Month ? 'surface-card border-amber-500 dark:border-gold-400 gold-glow' : 'surface-subtle'}">
          <div class="text-[10px] font-extrabold text-slate-500 dark:text-slate-400">${escapeHtml(t('monthly_pass'))}</div>
          <div class="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">රු. 900<span class="text-sm font-bold text-slate-500">/-</span></div>
          <ul class="text-xs text-slate-600 dark:text-slate-300 mt-3 space-y-1.5">
            <li>✓ සියලුම IQ පාඩම් (FREE Unlock)</li>
            <li>✓ සියලුම විභාග Model Papers (FREE Unlock)</li>
            <li>✓ Smart Mistake Bank & Analytics</li>
          </ul>
        </button>

        <button onclick="setSelectedPlanType('3month')"
          class="action-tile text-left rounded-2xl p-4 border relative transition ${is3Month ? 'surface-card border-amber-500 dark:border-gold-400 gold-glow' : 'surface-subtle'}">
          <span class="absolute -top-2.5 right-3 gold-gradient text-midnight-950 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow">${escapeHtml(t('best_value'))}</span>
          <div class="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400">${escapeHtml(t('three_month_pass'))}</div>
          <div class="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">රු. 2,200<span class="text-sm font-bold text-slate-500">/-</span></div>
          <div class="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold mt-0.5">මසකට රු. 733/- පමණයි • රු. 500/- ඉතිරියක්!</div>
          <ul class="text-xs text-slate-600 dark:text-slate-300 mt-2.5 space-y-1.5">
            <li>✓ සියලුම පාඩම් හා Model Papers</li>
            <li>✓ ඕනෑම තරග විභාගයක් සඳහා ප්‍රවේශය</li>
            <li>✓ Print-Ready Study Summaries</li>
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
          <div class="text-xs text-slate-600 dark:text-slate-300">PayHere කාඩ්පත් ගෙවීම් ඉක්මනින්ම එක් වේ. දැනට ක්ෂණික සක්‍රිය කිරීම සඳහා Bank Transfer හෝ WhatsApp හරහා සම්බන්ධ වන්න.</div>
          <div class="text-xl font-extrabold text-amber-700 dark:text-gold-400">
            ${is3Month ? 'රු. 2,200.00 (දින 90)' : 'රු. 900.00 (දින 30)'}
          </div>
          <a href="https://wa.me/94702529347?text=IQ%20Guru%20PRO%20Pass%20(${is3Month ? 'Rs.2200' : 'Rs.900'})%20-%20Email:%20${encodeURIComponent(appState.user.email)}"
            target="_blank" rel="noopener noreferrer"
            class="block w-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm py-3 rounded-xl shadow-lg transition">
            WhatsApp හරහා ක්ෂණිකව සක්‍රිය කරගන්න 💬
          </a>
        </div>
      ` : `
        <div class="surface-card rounded-2xl p-4 space-y-3.5">
          <div class="text-xs font-extrabold text-amber-700 dark:text-gold-400">
            පහත ගිණුමකට ${priceStr} තැන්පත් කරන්න (නම: I.A. Kandamby):
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            ${BANK_ACCOUNTS.map(b => `
              <div class="bg-slate-50 dark:bg-midnight-950/90 border border-slate-200 dark:border-slate-700/80 rounded-xl p-2.5 flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="text-xs font-bold text-slate-900 dark:text-white truncate">${escapeHtml(b.bank)}</div>
                  <div class="text-xs font-mono font-bold text-amber-700 dark:text-gold-400">${escapeHtml(b.acc)}</div>
                </div>
                <button onclick="copyText('${b.acc}', '${b.bank.replace(/'/g, "\\'")}')" class="bg-white dark:bg-midnight-800 hover:border-amber-500 border border-slate-300 dark:border-slate-600 text-[11px] font-bold text-slate-700 dark:text-slate-200 px-2.5 py-1.5 rounded-lg shrink-0 transition">
                  Copy
                </button>
              </div>
            `).join('')}
          </div>

          <div class="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-500/30 rounded-xl p-2.5 flex items-center justify-between gap-2">
            <div class="text-xs text-emerald-900 dark:text-emerald-200">
              <strong>WhatsApp:</strong> <span class="font-mono font-bold">070 252 9347</span>
            </div>
            <button onclick="copyText('0702529347', 'WhatsApp')" class="bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg">
              Copy
            </button>
          </div>

          <div>
            <label for="slip-file-input" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">රිසිට්පතේ ඡායාරූපය (JPG / PNG / WEBP — Max 5MB)</label>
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
            ${uiState.isSubmittingSlip ? '...' : `${escapeHtml(t('submit_slip_btn'))} (${priceStr})`}
          </button>
        </div>
      `}

      <!-- Separated FAQ Trigger (Keeps Page Clean) -->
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
 * 2. BANK SLIP UPLOAD (MAGIC-BYTE VALIDATION + PRIVATE RLS STORAGE)
 *************************************************************************/
export async function handleSlipFileChange(event) {
  const file = event.target?.files?.[0];
  if (!file) return;

  if (file.size > 5 * 1024 * 1024) {
    showToast('ඡායාරූපය 5MB ට වඩා අඩු විය යුතුය.', 'error');
    event.target.value = '';
    return;
  }

  const isRealImage = await validateImageMagicBytes(file);
  if (!isRealImage) {
    showToast('🛡️ වලංගු JPG, PNG හෝ WEBP ඡායාරූපයක් පමණක් තෝරන්න.', 'error', 4000);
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
    showToast('කරුණාකර පළමුව ඔබගේ බැංකු රිසිට්පතේ ඡායාරූපය තෝරන්න.', 'error');
    return;
  }
  if (!appState.user.id || uiState.isSubmittingSlip) return;

  uiState.isSubmittingSlip = true;
  appHooks.renderApp();

  const is3m = uiState.selectedPlanType === '3month';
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
      amount_lkr: is3m ? 2200 : 900,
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
    showToast('✅ රිසිට්පත සාර්ථකව උඩුගත විය! Admin පරීක්ෂාවෙන් පසු PRO සක්‍රිය වේ.', 'gold', 5000);
  } catch (err) {
    console.error('Slip submit error:', err);
    showToast('රිසිට්පත උඩුගත කිරීම අසාර්ථකයි: ' + (err.message || 'නැවත උත්සාහ කරන්න'), 'error', 4500);
  } finally {
    uiState.isSubmittingSlip = false;
    appHooks.renderApp();
  }
}

/*************************************************************************
 * 3. LIVE ADMIN CONTROL PANEL (STRICTLY role === 'admin')
 *************************************************************************/
export async function fetchAdminPendingSlips(includeSignedUrls = true) {
  if (appState.user.role !== 'admin') return;

  try {
    const [slipsRes, totalRes, proRes] = await Promise.all([
      sb.from('payment_slips')
        .select('*, profiles:user_id(nickname, phone)')
        .eq('status', 'pending')
        .order('created_at', { ascending: false }),
      sb.from('profiles').select('id', { count: 'exact', head: true }),
      sb.from('profiles').select('id', { count: 'exact', head: true }).eq('plan_status', 'pro')
    ]);

    if (slipsRes.error) {
      console.error('Admin slips query error:', slipsRes.error);
    }

    appState.adminStats = {
      totalUsers: totalRes.count || 0,
      activePro: proRes.count || 0
    };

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

export async function openAdminModal() {
  if (appState.user.role !== 'admin') {
    showToast('මෙම පිටුව Admin පරිශීලකයින්ට පමණි.', 'error');
    return;
  }

  openModal(`
    <div class="p-6 text-center">
      <div class="text-sm font-bold text-slate-600 dark:text-slate-300">Supabase වෙතින් Admin දත්ත පූරණය වෙමින් පවතී...</div>
    </div>
  `);

  await fetchAdminPendingSlips(true);
  const pending = appState.adminSlips;
  const utm = getUtmData();

  openModal(`
    <div class="p-5 flex flex-col max-h-[88vh]">
      <div class="flex items-center justify-between mb-3 shrink-0">
        <div>
          <h3 class="text-base font-extrabold text-amber-700 dark:text-gold-400">🛡️ IQ Guru Live Admin Panel</h3>
          <p class="text-[11px] text-slate-500 dark:text-slate-400">Real Bank Slip Approval • Bulk CSV Upload</p>
        </div>
        <button onclick="closeModal()" aria-label="${escapeHtml(t('close'))}" class="text-slate-400 hover:text-slate-900 dark:hover:text-white text-lg">✕</button>
      </div>

      <div class="overflow-y-auto space-y-4 pr-1">
        <div class="grid grid-cols-3 gap-2">
          <div class="surface-subtle rounded-xl p-2.5 text-center">
            <div class="text-lg font-extrabold text-slate-900 dark:text-white">${appState.adminStats.totalUsers}</div>
            <div class="text-[10px] text-slate-500 dark:text-slate-400">Total Users</div>
          </div>
          <div class="surface-subtle border-amber-400/50 rounded-xl p-2.5 text-center">
            <div class="text-lg font-extrabold text-amber-600 dark:text-amber-400">${pending.length}</div>
            <div class="text-[10px] text-slate-500 dark:text-slate-400">Pending Slips</div>
          </div>
          <div class="surface-subtle border-emerald-400/50 rounded-xl p-2.5 text-center">
            <div class="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">${appState.adminStats.activePro}</div>
            <div class="text-[10px] text-slate-500 dark:text-slate-400">Active PRO</div>
          </div>
        </div>

        <div class="bg-sky-50 dark:bg-midnight-800 border border-sky-200 dark:border-sky-500/30 rounded-2xl p-3 text-xs">
          <div class="font-extrabold text-sky-800 dark:text-sky-300 mb-1">📡 Session UTM Source</div>
          <div class="grid grid-cols-2 gap-1 text-[11px] text-slate-700 dark:text-slate-300">
            <div><strong>source:</strong> ${escapeHtml(utm.source)}</div>
            <div><strong>campaign:</strong> ${escapeHtml(utm.campaign)}</div>
          </div>
        </div>

        <div>
          <h4 class="text-xs font-extrabold text-slate-900 dark:text-white mb-2">🏦 Pending Bank Slips (${pending.length})</h4>
          ${pending.length === 0 ? `
            <div class="surface-subtle rounded-xl p-4 text-center text-xs text-slate-500 dark:text-slate-400">
              පරීක්ෂා කිරීමට නව රිසිට්පත් කිසිවක් නැත.
            </div>
          ` : pending.map(s => {
            const prof = s.profiles || {};
            const label = s.plan_type === '3month_2200' ? '3-මාසික (රු. 2,200)' : 'මාසික (රු. 900)';
            const timeStr = new Date(s.created_at).toLocaleString('si-LK');
            const safeSlipId = escapeHtml(s.id);
            return `
              <div class="surface-subtle border-amber-400/40 rounded-2xl p-3 mb-2.5">
                <div class="flex items-center justify-between text-xs mb-1">
                  <span class="font-extrabold text-slate-900 dark:text-white">${escapeHtml(prof.nickname || 'User')}</span>
                  <span class="text-[10px] text-slate-500 dark:text-slate-400">${escapeHtml(timeStr)}</span>
                </div>
                <div class="text-[11px] text-slate-600 dark:text-slate-300 mb-2">
                  ${escapeHtml(prof.phone || 'දුරකථන අංකය නැත')} • <strong class="text-amber-700 dark:text-gold-400">${label}</strong>
                </div>
                <a href="${escapeHtml(s.signedUrl)}" target="_blank" rel="noopener noreferrer" title="විශාල කර බලන්න">
                  <img src="${escapeHtml(s.signedUrl)}" alt="Bank Slip" class="w-full h-32 object-cover rounded-xl border border-slate-300 dark:border-slate-700 mb-2.5" />
                </a>
                <div class="grid grid-cols-3 gap-1.5">
                  <button onclick="adminHandleLiveSlip('${safeSlipId}', 'approve', 30)" class="bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold py-2 rounded-lg">Approve 30d<br>(Rs. 900)</button>
                  <button onclick="adminHandleLiveSlip('${safeSlipId}', 'approve', 90)" class="gold-gradient text-midnight-950 text-[10px] font-extrabold py-2 rounded-lg">Approve 90d<br>(Rs. 2,200)</button>
                  <button onclick="adminHandleLiveSlip('${safeSlipId}', 'reject', 0)" class="bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold py-2 rounded-lg">Reject</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="surface-subtle rounded-2xl p-3.5 space-y-2">
          <h4 class="text-xs font-extrabold text-slate-900 dark:text-white">📊 Bulk CSV Question Upload (Live DB)</h4>
          <p class="text-[11px] text-slate-500 dark:text-slate-400">Sample CSV ආකෘතියට අනුව සැකසූ ප්‍රශ්න එකවර Supabase <code>questions</code> වගුවට Upload කරන්න.</p>
          <div class="grid grid-cols-2 gap-2">
            <button onclick="downloadSampleCsv()" class="bg-white dark:bg-midnight-950 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 text-[11px] font-bold py-2 rounded-xl">⬇ Sample CSV</button>
            <label class="cursor-pointer text-center bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold py-2 rounded-xl">
              ⬆ Upload CSV
              <input type="file" accept=".csv,text/csv" onchange="handleLiveCsvUpload(event)" class="hidden" />
            </label>
          </div>
        </div>
      </div>
    </div>
  `);
}

export async function adminHandleLiveSlip(slipId, action, days) {
  if (appState.user.role !== 'admin') return;

  try {
    if (action === 'approve') {
      const { error } = await sb.rpc('admin_approve_slip', { p_slip_id: slipId, p_days: days });
      if (error) throw error;
      showToast(`👑 PRO Pass (${days} Days) සාර්ථකව සක්‍රිය කළා!`, 'gold', 4000);
    } else {
      const { error } = await sb.rpc('admin_reject_slip', { p_slip_id: slipId });
      if (error) throw error;
      showToast('රිසිට්පත ප්‍රතික්ෂේප කළා.', 'info');
    }
    await openAdminModal();
    appHooks.renderApp();
  } catch (err) {
    console.error('Admin RPC error:', err);
    showToast('දෝෂය: ' + (err.message || 'නැවත උත්සාහ කරන්න'), 'error');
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
  showToast('Sample CSV Template එක Download විය!', 'success');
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
    showToast('CSV ගොනුව 2MB ට වඩා අඩු විය යුතුය.', 'error');
    event.target.value = '';
    return;
  }

  try {
    const rawText = (await file.text()).replace(/^\uFEFF/, '');
    const lines = rawText.split(/\r?\n/).filter(l => l.trim().length > 0);
    if (lines.length < 2) throw new Error('CSV ගොනුවේ දත්ත නොමැත.');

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

    if (rows.length === 0) throw new Error('වලංගු ප්‍රශ්න පේළි හමු නොවීය.');

    const { error } = await sb.from('questions').insert(rows);
    if (error) throw error;

    showToast(`✅ ප්‍රශ්න ${rows.length}ක් සාර්ථකව Supabase Database එකට Upload විය!`, 'success', 4000);
  } catch (err) {
    console.error('CSV upload error:', err);
    showToast('CSV Upload දෝෂය: ' + (err.message || 'ආකෘතිය පරීක්ෂා කරන්න'), 'error', 4500);
  } finally {
    event.target.value = '';
  }
}