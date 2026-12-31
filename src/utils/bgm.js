const LAGU_SRC = `${import.meta.env.BASE_URL}audio/hindia-evaluasi.mp3`;
const MULAI_DETIK = 15;
const VOL_MAKS = 0.88;

let elAudio = null;
let udahSiap = false;
let mintaPutar = false;
let idRaf = null;
let listenerAktif = false;

function siapkanAudio() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  if (!elAudio) {
    const lama = document.getElementById('bgm-evaluasi');
    if (lama) {
      elAudio = lama;
      return elAudio;
    }
    const el = document.createElement('audio');
    el.id = 'bgm-evaluasi';
    el.src = LAGU_SRC;
    el.preload = 'auto';
    el.loop = false;
    el.playsInline = true;
    el.style.display = 'none';
    document.body.appendChild(el);
    elAudio = el;
  }
  return elAudio;
}

function stopFade() {
  if (idRaf !== null) {
    cancelAnimationFrame(idRaf);
    idRaf = null;
  }
}

function naikkanVolume(audio, durasi = 900) {
  stopFade();
  const awal = performance.now();
  audio.volume = 0.02;

  const jalan = (skrg) => {
    const p = Math.min(1, (skrg - awal) / durasi);
    const halus = 1 - Math.pow(1 - p, 2);
    audio.volume = Math.min(1, 0.02 + (VOL_MAKS - 0.02) * halus);
    if (p < 1 && !audio.paused) {
      idRaf = requestAnimationFrame(jalan);
    } else {
      idRaf = null;
    }
  };

  idRaf = requestAnimationFrame(jalan);
}

function lompatKe15(audio) {
  const geser = () => {
    try {
      if (audio.duration && Number.isFinite(audio.duration)) {
        audio.currentTime = Math.min(MULAI_DETIK, Math.max(0, audio.duration - 1));
      } else {
        audio.currentTime = MULAI_DETIK;
      }
    } catch {}
  };

  if (audio.readyState >= 1) {
    geser();
  } else {
    audio.addEventListener('loadedmetadata', geser, { once: true });
    audio.load();
  }
}

export function initBgm() {
  const audio = siapkanAudio();
  if (!audio) return;

  if (!audio.paused && !audio.ended && mintaPutar) {
    udahSiap = true;
    return;
  }

  if (udahSiap) return;

  try {
    audio.muted = true;
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        udahSiap = true;
        if (!mintaPutar) {
          audio.pause();
          audio.muted = false;
          lompatKe15(audio);
        } else {
          audio.muted = false;
        }
      }).catch(() => {
        audio.muted = false;
      });
    } else {
      audio.muted = false;
    }
  } catch {
    audio.muted = false;
  }
}

export function putarEvaluasi() {
  const audio = siapkanAudio();
  if (!audio) return;

  mintaPutar = true;
  audio.muted = false;
  lompatKe15(audio);

  const cobaMain = () => {
    try {
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (audio.currentTime < MULAI_DETIK - 0.5) {
            lompatKe15(audio);
          }
          naikkanVolume(audio, 950);
        }).catch(() => {
          pasangFallbackKlik(audio);
        });
      } else {
        naikkanVolume(audio, 950);
      }
    } catch {
      pasangFallbackKlik(audio);
    }
  };

  if (audio.readyState >= 1) {
    cobaMain();
  } else {
    audio.addEventListener(
      'canplay',
      () => {
        if (mintaPutar && audio.paused) {
          lompatKe15(audio);
          cobaMain();
        }
      },
      { once: true }
    );
    cobaMain();
  }
}

function pasangFallbackKlik(audio) {
  if (listenerAktif || typeof window === 'undefined') return;
  listenerAktif = true;

  const lanjut = () => {
    listenerAktif = false;
    window.removeEventListener('pointerdown', lanjut);
    window.removeEventListener('keydown', lanjut);
    window.removeEventListener('touchstart', lanjut);

    if (!mintaPutar || !audio.paused) return;
    audio.muted = false;
    lompatKe15(audio);
    audio
      .play()
      .then(() => {
        if (audio.currentTime < MULAI_DETIK - 0.5) {
          lompatKe15(audio);
        }
        naikkanVolume(audio, 950);
      })
      .catch(() => {});
  };

  window.addEventListener('pointerdown', lanjut, { once: true });
  window.addEventListener('keydown', lanjut, { once: true });
  window.addEventListener('touchstart', lanjut, { once: true });
}
