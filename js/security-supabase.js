/*************************************************************************
 * IQ Guru (IQ ගුරු) — Security Controls & Live Supabase Client (PKCE)
 * File: js/security-supabase.js
 *************************************************************************/

export const SUPABASE_URL = 'https://kucdvojqcfmrzwqunbvv.supabase.co';
export const SUPABASE_HOST = 'kucdvojqcfmrzwqunbvv.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt1Y2R2b2pxY2Ztcnp3cXVuYnZ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMDQ2MzYsImV4cCI6MjExMTc4MDYzNn0.AfFbRQDTyeNHApcSDUHgqBTdi8X2g6O0ES7dltbEhok';

// Frozen Security Allowlists (Prevents runtime tampering)
export const SECURITY_CONFIG = Object.freeze({
  CANONICAL_APP_URL: 'https://iq-guru-web.vercel.app/',
  ALLOWED_REDIRECT_ORIGINS: Object.freeze([
    'https://iq-guru-web.vercel.app'
  ]),
  ALLOWED_DEV_HOSTS: Object.freeze(['localhost', '127.0.0.1']),
  ALLOWED_REDIRECT_PATHS: Object.freeze(['/', '/index.html']),
  DANGEROUS_REDIRECT_PARAMS: Object.freeze([
    'redirect', 'redirect_to', 'redirect_uri', 'next', 'return',
    'returnTo', 'return_url', 'continue', 'url', 'goto', 'dest'
  ]),
  OAUTH_INTENT_KEY: 'iq_guru_oauth_csrf_intent_v1',
  OAUTH_INTENT_TTL_MS: 10 * 60 * 1000, // 10 minutes
  AUTH_RATE_KEY: 'iq_guru_auth_rate_v1',
  MAX_AUTH_FAILURES: 5,
  AUTH_LOCKOUT_MS: 60 * 1000 // 60 seconds cooldown
});

let pendingSecurityAlert = null;

export function consumePendingSecurityAlert() {
  const msg = pendingSecurityAlert;
  pendingSecurityAlert = null;
  return msg;
}

// 1. HTML Entity Escaping (Prevents XSS in dynamic UI & toasts)
export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// 2. Strict Redirect URI Validation (Blocks Unauthorized Origins, Schemes & Paths)
export function getStrictRedirectUri() {
  try {
    const loc = window.location;
    const isLocalDev = loc.protocol === 'http:' && SECURITY_CONFIG.ALLOWED_DEV_HOSTS.includes(loc.hostname);
    const isAllowedProd = loc.protocol === 'https:' && SECURITY_CONFIG.ALLOWED_REDIRECT_ORIGINS.includes(loc.origin);

    if (!isAllowedProd && !isLocalDev) {
      return SECURITY_CONFIG.CANONICAL_APP_URL;
    }

    const safePath = SECURITY_CONFIG.ALLOWED_REDIRECT_PATHS.includes(loc.pathname)
      ? loc.pathname
      : '/';
    const candidate = new URL(safePath, loc.origin);

    if (candidate.username || candidate.password) {
      return SECURITY_CONFIG.CANONICAL_APP_URL;
    }
    return candidate.origin + candidate.pathname;
  } catch (e) {
    return SECURITY_CONFIG.CANONICAL_APP_URL;
  }
}

// 3. Open Redirect & Phishing URL Validator
export function validateSafeUrl(rawUrl, options = {}) {
  const allowExternalHosts = Array.isArray(options.allowExternalHosts) ? options.allowExternalHosts : [];
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();

  // Block protocol-relative (//evil.com), backslash bypasses, control chars, and dangerous schemes
  if (!trimmed || /^(\/\/|\\|[\x00-\x1f])/.test(trimmed) || trimmed.includes('\\')) {
    return null;
  }
  if (/^(javascript|data|vbscript|file|blob):/i.test(trimmed)) {
    return null;
  }

  try {
    const parsed = new URL(trimmed, window.location.origin);
    if (parsed.username || parsed.password) return null;

    if (parsed.origin === window.location.origin) {
      return parsed.href;
    }
    if (parsed.protocol !== 'https:') return null;
    if (allowExternalHosts.includes(parsed.hostname)) {
      return parsed.href;
    }
    return null;
  } catch (e) {
    return null;
  }
}

// 4. Cryptographic OAuth CSRF State/Intent Validation (Prevents Login CSRF & Code Injection)
function generateCryptoNonce(bytes = 24) {
  const arr = new Uint8Array(bytes);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < bytes; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr, b => b.toString(16).padStart(2, '0')).join('');
}

export function createOAuthCsrfIntent() {
  const payload = JSON.stringify({
    nonce: generateCryptoNonce(24),
    origin: window.location.origin,
    issuedAt: Date.now()
  });
  try { sessionStorage.setItem(SECURITY_CONFIG.OAUTH_INTENT_KEY, payload); } catch (e) {}
  try { localStorage.setItem(SECURITY_CONFIG.OAUTH_INTENT_KEY, payload); } catch (e) {}
}

export function consumeOAuthCsrfIntent() {
  let raw = null;
  try { raw = sessionStorage.getItem(SECURITY_CONFIG.OAUTH_INTENT_KEY); } catch (e) {}
  if (!raw) {
    try { raw = localStorage.getItem(SECURITY_CONFIG.OAUTH_INTENT_KEY); } catch (e) {}
  }
  // Single-use: erase immediately after reading to prevent replay attacks
  try { sessionStorage.removeItem(SECURITY_CONFIG.OAUTH_INTENT_KEY); } catch (e) {}
  try { localStorage.removeItem(SECURITY_CONFIG.OAUTH_INTENT_KEY); } catch (e) {}

  if (!raw) return false;
  try {
    const parsed = JSON.parse(raw);
    const isFresh = (Date.now() - Number(parsed.issuedAt || 0)) <= SECURITY_CONFIG.OAUTH_INTENT_TTL_MS;
    const isSameOrigin = parsed.origin === window.location.origin;
    const hasValidNonce = typeof parsed.nonce === 'string' && /^[a-f0-9]{48}$/.test(parsed.nonce);
    return Boolean(isFresh && isSameOrigin && hasValidNonce);
  } catch (e) {
    return false;
  }
}

export function scrubUrlParameters(keysToRemove = [], clearSensitiveHash = false) {
  try {
    if (window.location.protocol === 'blob:') return;
    const url = new URL(window.location.href);
    let modified = false;

    keysToRemove.forEach(k => {
      if (url.searchParams.has(k)) {
        url.searchParams.delete(k);
        modified = true;
      }
    });

    if (clearSensitiveHash && /(access_token|refresh_token|provider_token|error)=/i.test(url.hash)) {
      url.hash = '';
      modified = true;
    }

    if (modified) {
      const qs = url.searchParams.toString();
      history.replaceState(null, '', url.pathname + (qs ? '?' + qs : '') + url.hash);
    }
  } catch (e) {
    console.error('URL scrub skipped:', e);
  }
}

// 5. Pre-Auth Guard (Runs BEFORE Supabase SDK initializes to block Open Redirects & CSRF)
function enforcePreAuthSecurityGuards() {
  try {
    const params = new URLSearchParams(window.location.search);

    // Block Open Redirect / Phishing query parameters
    const blockedParams = [];
    SECURITY_CONFIG.DANGEROUS_REDIRECT_PARAMS.forEach(param => {
      if (params.has(param)) {
        const val = params.get(param) || '';
        if (!validateSafeUrl(val, { allowExternalHosts: [] })) {
          blockedParams.push(param);
        }
      }
    });
    if (blockedParams.length > 0) {
      scrubUrlParameters(blockedParams, false);
      pendingSecurityAlert = '🛡️ අනාරක්ෂිත Redirect සබැඳියක් (Phishing Attempt) අවහිර කරන ලදී.';
    }

    // Scrub OAuth provider error parameters cleanly
    if (params.has('error') || params.has('error_description')) {
      scrubUrlParameters(['error', 'error_code', 'error_description', 'state'], true);
      pendingSecurityAlert = 'Google පිවිසුම අවලංගු විය. කරුණාකර නැවත උත්සාහ කරන්න.';
    }

    // Enforce OAuth CSRF State/Intent validation before PKCE ?code= exchange
    if (params.has('code')) {
      const validCsrf = consumeOAuthCsrfIntent();
      if (!validCsrf) {
        scrubUrlParameters(['code', 'state'], true);
        pendingSecurityAlert = '🛡️ ආරක්ෂක පරීක්ෂාව (OAuth CSRF State Validation) අසාර්ථකයි. කරුණාකර නැවත Google මගින් පිවිසෙන්න.';
      }
    }
  } catch (e) {
    console.error('Pre-auth guard error:', e);
  }
}

// 6. Brute-Force Login Rate Limiting
function getAuthRateState() {
  try {
    return JSON.parse(sessionStorage.getItem(SECURITY_CONFIG.AUTH_RATE_KEY)) || { failures: 0, lockedUntil: 0 };
  } catch (e) {
    return { failures: 0, lockedUntil: 0 };
  }
}

export function checkAuthRateLimit() {
  const rec = getAuthRateState();
  if (rec.lockedUntil && Date.now() < rec.lockedUntil) {
    const waitSec = Math.ceil((rec.lockedUntil - Date.now()) / 1000);
    return { allowed: false, waitSec };
  }
  return { allowed: true, waitSec: 0 };
}

export function recordAuthFailure() {
  const rec = getAuthRateState();
  const failures = (rec.failures || 0) + 1;
  const lockedUntil = failures >= SECURITY_CONFIG.MAX_AUTH_FAILURES
    ? Date.now() + SECURITY_CONFIG.AUTH_LOCKOUT_MS
    : 0;
  try {
    sessionStorage.setItem(SECURITY_CONFIG.AUTH_RATE_KEY, JSON.stringify({
      failures: lockedUntil ? 0 : failures,
      lockedUntil
    }));
  } catch (e) {}
}

export function clearAuthFailures() {
  try { sessionStorage.removeItem(SECURITY_CONFIG.AUTH_RATE_KEY); } catch (e) {}
}

// 7. UTM, CSV Formula Injection & Binary Image Magic-Byte Validators
export function sanitizeUtmValue(val, fallback) {
  if (!val || typeof val !== 'string') return fallback;
  const cleaned = val.replace(/[^a-zA-Z0-9_\-\s/]/g, '').trim().slice(0, 64);
  return cleaned || fallback;
}

export function sanitizeCsvCell(val) {
  const str = String(val ?? '').trim();
  return /^[=+\-@\t\r]/.test(str) ? "'" + str : str;
}

export async function validateImageMagicBytes(file) {
  const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedMimes.includes(file.type)) return false;
  try {
    const buf = await file.slice(0, 12).arrayBuffer();
    const bytes = new Uint8Array(buf);
    const isJpeg = bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF;
    const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47;
    const isWebp = bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
      && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
    return isJpeg || isPng || isWebp;
  } catch (e) {
    return false;
  }
}

// Execute Pre-Auth Security Guards BEFORE initializing Supabase SDK
enforcePreAuthSecurityGuards();

// Initialize Live Supabase Client with PKCE Flow
export const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    flowType: 'pkce',
    detectSessionInUrl: true,
    persistSession: true,
    autoRefreshToken: true
  }
});