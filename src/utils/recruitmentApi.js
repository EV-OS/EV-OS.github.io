import { APPLICANTS_DB, RECRUITMENT_CONTACTS, SCRIPT_URL } from '../data/recruitmentData';

/**
 * Checks whether a real Google Apps Script Web App URL has been configured.
 */
export function isAppsScriptConfigured() {
  const url = (SCRIPT_URL || '').trim();
  return /^https?:\/\//i.test(url) && !url.includes('TEMPEL_WEB_APP_URL_DI_SINI');
}

/**
 * Case- and underscore-insensitive object property lookup so Google Sheet headers
 * like `NAMA`, `Nama`, `nama_lengkap`, `NIM`, `EMAIL`, `RESULT` all match reliably.
 */
function pickField(obj, candidateKeys) {
  if (!obj || typeof obj !== 'object') return undefined;
  const normalizedMap = new Map();
  for (const [k, v] of Object.entries(obj)) {
    const normKey = String(k).trim().toLowerCase().replace(/[\s_-]+/g, '');
    if (!normalizedMap.has(normKey)) {
      normalizedMap.set(normKey, v);
    }
  }
  for (const key of candidateKeys) {
    const normCandidate = key.toLowerCase().replace(/[\s_-]+/g, '');
    if (normalizedMap.has(normCandidate)) {
      const val = normalizedMap.get(normCandidate);
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        return val;
      }
    }
  }
  return undefined;
}

/**
 * Determines qualification status from primitive string/boolean/number values.
 * Explicitly treats "lolos" as accepted ('interview') and "gagal" as rejected ('not_selected').
 */
function parseQualificationStatus(rawStatus) {
  if (typeof rawStatus === 'boolean') {
    return rawStatus;
  }
  if (typeof rawStatus === 'number') {
    return rawStatus === 1;
  }
  if (rawStatus == null) {
    return false;
  }

  const normalized = String(rawStatus).trim().toLowerCase();
  if (!normalized) return false;

  const isRejected =
    /\b(gagal|tidak\s*lolos|tidak\s*lulus|tidak|not\s*selected|not\s*passed|reject|rejected|failed|fail|declined|belum)\b/i.test(
      normalized
    );
  if (isRejected) return false;

  const isAccepted =
    /\b(lolos|lulus|pass|passed|accepted|accept|qualified|interview|diterima|selamat|yes|ya|true|1)\b/i.test(
      normalized
    );
  return isAccepted;
}

/**
 * Normalizes flexible Google Sheets / Apps Script responses into the shape
 * expected by the Result & Next Steps UI.
 */
export function normalizeApplicantResult(dataOrResult, fallbackNim, fallbackEmail, fullResponse = {}) {
  const isPrimitiveResult =
    dataOrResult == null ||
    typeof dataOrResult === 'string' ||
    typeof dataOrResult === 'number' ||
    typeof dataOrResult === 'boolean';

  const r = !isPrimitiveResult && typeof dataOrResult === 'object' ? dataOrResult : {};
  const top = fullResponse && typeof fullResponse === 'object' ? fullResponse : {};

  const nim = String(
    pickField(r, ['nim']) ?? pickField(top, ['nim']) ?? fallbackNim ?? ''
  ).trim();

  const email = String(
    pickField(r, ['email', 'mail']) ?? pickField(top, ['email', 'mail']) ?? fallbackEmail ?? ''
  ).trim();

  const name = String(
    pickField(r, ['nama', 'name', 'fullname', 'namalengkap']) ??
      pickField(top, ['nama', 'name', 'fullname', 'namalengkap']) ??
      ''
  ).trim();

  const faculty = String(
    pickField(r, ['faculty', 'fakultas', 'prodi', 'jurusan', 'major', 'department']) ??
      pickField(top, ['faculty', 'fakultas', 'prodi', 'jurusan', 'major', 'department']) ??
      ''
  ).trim();

  const applicationId = String(
    pickField(r, ['applicationid', 'ref', 'id']) ??
      pickField(top, ['applicationid', 'ref', 'id']) ??
      (nim ? `EVOS-27-${nim.slice(-4)}` : 'EVOS-27')
  ).trim();

  const rawWag = String(
    pickField(r, ['wag', 'wa', 'walink', 'whatsapp', 'waglink', 'groupurl']) ??
      pickField(top, ['wag', 'wa', 'walink', 'whatsapp', 'waglink', 'groupurl']) ??
      ''
  ).trim();

  const rawDivision = String(
    pickField(r, ['division', 'divisi', 'choice', 'pilihan']) ??
      pickField(top, ['division', 'divisi', 'choice', 'pilihan']) ??
      ''
  ).trim();
  // Clean spacing around colons (e.g. "Non-Technical:Administration" -> "Non-Technical: Administration")
  const division = rawDivision.replace(/\s*:\s*/, ': ');

  const rawStatus = isPrimitiveResult
    ? dataOrResult
    : (pickField(r, ['result', 'status', 'hasil', 'decision', 'keterangan', 'lolos', 'passed']) ??
      pickField(top, ['result', 'status', 'hasil', 'decision', 'keterangan', 'lolos', 'passed']));

  const qualified = parseQualificationStatus(rawStatus);
  const configuredGroupUrl = /^https?:\/\//i.test(RECRUITMENT_CONTACTS.groupUrl || '')
    ? RECRUITMENT_CONTACTS.groupUrl
    : '';
  // Use configured cohort WhatsApp Group URL for qualified applicants, falling back to per-row WAG
  const wagUrl = qualified
    ? configuredGroupUrl || (/^https?:\/\//i.test(rawWag) ? rawWag : '')
    : '';

  return {
    nim,
    email,
    name,
    faculty,
    applicationId,
    wagUrl,
    division: qualified ? division : '',
    rawResult: rawStatus != null ? String(rawStatus).trim() : '',
    status: qualified ? 'interview' : 'not_selected',
    customMessage: String(
      pickField(r, ['message', 'catatan', 'notes']) ?? ''
    ).trim(),
  };
}

/**
 * Single fetch attempt with explicit Apps Script-friendly flags:
 * - `credentials: 'omit'` prevents Google multi-account cookie issues on 302 redirects
 * - `redirect: 'follow'` follows Google's script.googleusercontent.com echo redirect
 * - 15s AbortController timeout
 */
async function postToAppsScript(url, payload) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(url, {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const rawText = await response.text();
    if (!response.ok) {
      throw new Error(`Apps Script HTTP ${response.status}`);
    }

    let data;
    try {
      data = JSON.parse(rawText);
    } catch {
      // Google Apps Script returns HTML instead of JSON if deployment access isn't "Anyone"
      // or if the script threw an unhandled server error.
      const looksLikeAuthHtml = /accounts\.google\.com|ServiceLogin/i.test(rawText);
      throw new Error(
        looksLikeAuthHtml
          ? 'Apps Script deployment requires public access ("Who has access: Anyone").'
          : 'Apps Script returned an invalid non-JSON response.'
      );
    }

    return data;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Fetches applicant screening result from Google Apps Script Web App (`SCRIPT_URL`),
 * with 1 automatic retry on transient network/redirect errors.
 */
export async function cekHasil(nim, email) {
  const cleanNim = nim.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (!isAppsScriptConfigured()) {
    const found = APPLICANTS_DB.find(
      (record) =>
        record.nim.toLowerCase() === cleanNim.toLowerCase() &&
        record.email.toLowerCase() === cleanEmail
    );

    if (found) {
      return {
        ok: true,
        found: true,
        applicant: found,
        message: 'Found',
      };
    }

    return {
      ok: true,
      found: false,
      applicant: null,
      message:
        'No matching application found for that NIM and E-MAIL. Please verify both fields or select a demo profile below.',
    };
  }

  const url = SCRIPT_URL.trim();
  let data;

  try {
    data = await postToAppsScript(url, { nim: cleanNim, email: cleanEmail });
  } catch (firstErr) {
    // Automatic single retry for transient network / Google redirect hiccups
    const isConfigErr = /public access|non-JSON/i.test(firstErr?.message || '');
    if (isConfigErr) throw firstErr;

    await new Promise((r) => setTimeout(r, 450));
    data = await postToAppsScript(url, { nim: cleanNim, email: cleanEmail });
  }

  if (data && data.ok && data.found) {
    return {
      ok: true,
      found: true,
      applicant: normalizeApplicantResult(data.result, cleanNim, cleanEmail, data),
      message: data.message || '',
    };
  }

  return {
    ok: Boolean(data?.ok),
    found: false,
    applicant: null,
    message:
      data?.message ||
      'No matching application found for that NIM and E-MAIL. Please check your credentials and try again.',
  };
}
