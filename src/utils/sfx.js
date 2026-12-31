const SFX_MOBIL = `${import.meta.env.BASE_URL}audio/accepted-race.mp3?v=7`;
const MULAI_DETIK = 3.0;
const GAIN_SUARA = 0.94;

let ctxGlobal = null;
let cacheBuf = null;
let janjiLoad = null;
let srcAktif = null;
let gainAktif = null;

function ambilCtx() {
  if (typeof window === 'undefined') return null;
  if (!ctxGlobal) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      ctxGlobal = new Ctx();
    }
  }
  return ctxGlobal;
}

function muatBuffer(ctx) {
  if (cacheBuf) return Promise.resolve(cacheBuf);
  if (janjiLoad) return janjiLoad;

  janjiLoad = fetch(SFX_MOBIL)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.arrayBuffer();
    })
    .then((ab) => ctx.decodeAudioData(ab))
    .then((buf) => {
      cacheBuf = buf;
      janjiLoad = null;
      return buf;
    })
    .catch((err) => {
      janjiLoad = null;
      throw err;
    });

  return janjiLoad;
}

export function initSfx() {
  const ctx = ambilCtx();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  } catch {}

  muatBuffer(ctx).catch(() => {});
}

export function matikanSfxLolos(fadeDetik = 0.15) {
  const src = srcAktif;
  const gain = gainAktif;
  const ctx = ctxGlobal;
  srcAktif = null;
  gainAktif = null;

  if (!src || !gain || !ctx) return;

  try {
    if (fadeDetik > 0 && ctx.state === 'running') {
      const skrg = ctx.currentTime;
      gain.gain.cancelScheduledValues(skrg);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), skrg);
      gain.gain.exponentialRampToValueAtTime(0.0001, skrg + fadeDetik);
      src.stop(skrg + fadeDetik + 0.02);
    } else {
      src.stop();
    }
  } catch {}
}

export function putarSfxLolos() {
  const ctx = ambilCtx();
  if (!ctx) return;

  matikanSfxLolos(0);
  const waktuMulai = performance.now();

  muatBuffer(ctx)
    .then(async (buf) => {
      try {
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
      } catch {}
      if (ctx.state !== 'running') return;

      const lewat = (performance.now() - waktuMulai) / 1000;
      const sisaDelay = MULAI_DETIK - lewat;

      const waktuJalan = ctx.currentTime + Math.max(0, sisaDelay);
      const offset = sisaDelay < 0 ? Math.min(buf.duration - 0.15, -sisaDelay) : 0;

      const src = ctx.createBufferSource();
      src.buffer = buf;

      const nodeGain = ctx.createGain();
      nodeGain.gain.setValueAtTime(GAIN_SUARA, waktuJalan);

      src.connect(nodeGain);
      nodeGain.connect(ctx.destination);

      src.start(waktuJalan, offset);
      srcAktif = src;
      gainAktif = nodeGain;

      src.onended = () => {
        if (srcAktif === src) {
          srcAktif = null;
          gainAktif = null;
        }
      };
    })
    .catch(() => {});
}
