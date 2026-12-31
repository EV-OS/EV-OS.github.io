import { DATA_LOKAL, KONTAK_TIM, URL_SCRIPT } from './config';

export function cekUrlAktif() {
  const link = (URL_SCRIPT || '').trim();
  return /^https?:\/\//i.test(link) && !link.includes('TEMPEL_WEB_APP_URL_DI_SINI');
}

function ambilField(obj, listKey) {
  if (!obj || typeof obj !== 'object') return undefined;
  const mapKey = new Map();
  for (const [k, v] of Object.entries(obj)) {
    const bersih = String(k).trim().toLowerCase().replace(/[\s_-]+/g, '');
    if (!mapKey.has(bersih)) {
      mapKey.set(bersih, v);
    }
  }
  for (const key of listKey) {
    const target = key.toLowerCase().replace(/[\s_-]+/g, '');
    if (mapKey.has(target)) {
      const val = mapKey.get(target);
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        return val;
      }
    }
  }
  return undefined;
}

function cekLolos(statusMentah) {
  if (typeof statusMentah === 'boolean') return statusMentah;
  if (typeof statusMentah === 'number') return statusMentah === 1;
  if (statusMentah == null) return false;

  const teks = String(statusMentah).trim().toLowerCase();
  if (!teks) return false;

  const gagal =
    /\b(gagal|tidak\s*lolos|tidak\s*lulus|tidak|not\s*selected|not\s*passed|reject|rejected|failed|fail|declined|belum)\b/i.test(
      teks
    );
  if (gagal) return false;

  return /\b(lolos|lulus|pass|passed|accepted|accept|qualified|interview|diterima|selamat|yes|ya|true|1)\b/i.test(
    teks
  );
}

export function formatDataPeserta(dataRaw, inputNim, inputEmail, fullRes = {}) {
  const tipeBiasa =
    dataRaw == null ||
    typeof dataRaw === 'string' ||
    typeof dataRaw === 'number' ||
    typeof dataRaw === 'boolean';

  const row = !tipeBiasa && typeof dataRaw === 'object' ? dataRaw : {};
  const atas = fullRes && typeof fullRes === 'object' ? fullRes : {};

  const nim = String(
    ambilField(row, ['nim']) ?? ambilField(atas, ['nim']) ?? inputNim ?? ''
  ).trim();

  const email = String(
    ambilField(row, ['email', 'mail']) ?? ambilField(atas, ['email', 'mail']) ?? inputEmail ?? ''
  ).trim();

  const nama = String(
    ambilField(row, ['nama', 'name', 'fullname', 'namalengkap']) ??
      ambilField(atas, ['nama', 'name', 'fullname', 'namalengkap']) ??
      ''
  ).trim();

  const wagRow = String(
    ambilField(row, ['wag', 'wa', 'walink', 'whatsapp', 'waglink', 'groupurl']) ??
      ambilField(atas, ['wag', 'wa', 'walink', 'whatsapp', 'waglink', 'groupurl']) ??
      ''
  ).trim();

  const divisiMentah = String(
    ambilField(row, ['division', 'divisi', 'choice', 'pilihan']) ??
      ambilField(atas, ['division', 'divisi', 'choice', 'pilihan']) ??
      ''
  ).trim();
  const divisi = divisiMentah.replace(/\s*:\s*/, ': ');

  const nilaiStatus = tipeBiasa
    ? dataRaw
    : (ambilField(row, ['result', 'status', 'hasil', 'decision', 'keterangan', 'lolos', 'passed']) ??
      ambilField(atas, ['result', 'status', 'hasil', 'decision', 'keterangan', 'lolos', 'passed']));

  const lolos = cekLolos(nilaiStatus);
  const grupDefault = /^https?:\/\//i.test(KONTAK_TIM.linkGrup || '') ? KONTAK_TIM.linkGrup : '';
  const linkWa = lolos ? grupDefault || (/^https?:\/\//i.test(wagRow) ? wagRow : '') : '';

  return {
    nim,
    email,
    nama,
    linkWa,
    divisi: lolos ? divisi : '',
    status: lolos ? 'lolos' : 'gagal',
    catatan: String(ambilField(row, ['message', 'catatan', 'notes']) ?? '').trim(),
  };
}

async function kirimKeScript(url, payload) {
  const ctrl = new AbortController();
  const batasWaktu = setTimeout(() => ctrl.abort(), 15000);

  try {
    const res = await fetch(url, {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    });

    const teksRes = await res.text();
    if (!res.ok) {
      throw new Error(`Apps Script HTTP ${res.status}`);
    }

    try {
      return JSON.parse(teksRes);
    } catch {
      const kenaLogin = /accounts\.google\.com|ServiceLogin/i.test(teksRes);
      throw new Error(
        kenaLogin
          ? 'Apps Script deployment requires public access ("Who has access: Anyone").'
          : 'Apps Script returned an invalid non-JSON response.'
      );
    }
  } finally {
    clearTimeout(batasWaktu);
  }
}

export async function cekHasil(nimInput, emailInput) {
  const nim = (nimInput || '').trim();
  const email = (emailInput || '').trim();

  if (cekUrlAktif()) {
    let data;
    try {
      data = await kirimKeScript(URL_SCRIPT.trim(), { nim, email });
    } catch (errAwal) {
      const gagalJaringan =
        errAwal?.name === 'TypeError' ||
        errAwal?.name === 'AbortError' ||
        /Failed to fetch|NetworkError|Load failed/i.test(errAwal?.message || '');

      if (!gagalJaringan) {
        throw errAwal;
      }
      await new Promise((r) => setTimeout(r, 450));
      data = await kirimKeScript(URL_SCRIPT.trim(), { nim, email });
    }

    if (data && data.ok && data.found) {
      const raw = data.result !== undefined ? data.result : data;
      return {
        ok: true,
        found: true,
        peserta: formatDataPeserta(raw, nim, email, data),
      };
    }

    return {
      ok: Boolean(data?.ok),
      found: false,
      message:
        data?.message ||
        'No matching application found for that NIM and E-MAIL. Please verify both fields.',
    };
  }

  await new Promise((r) => setTimeout(r, 320));
  const ketemu = DATA_LOKAL.find(
    (item) => item.nim === nim && item.email.toLowerCase() === email.toLowerCase()
  );

  if (!ketemu) {
    return {
      ok: false,
      found: false,
      message:
        'No matching application found for that NIM and E-MAIL. Please verify both fields.',
    };
  }

  return {
    ok: true,
    found: true,
    peserta: {
      nim: ketemu.nim,
      email: ketemu.email,
      nama: ketemu.name,
      linkWa: ketemu.status === 'interview' ? KONTAK_TIM.linkGrup : '',
      divisi: '',
      status: ketemu.status === 'interview' ? 'lolos' : 'gagal',
      catatan: '',
    },
  };
}
