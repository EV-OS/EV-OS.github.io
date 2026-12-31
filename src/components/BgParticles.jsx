import React, { useEffect, useRef } from 'react';

export default function BgParticles() {
  const refCanvas = useRef(null);

  useEffect(() => {
    const canvas = refCanvas.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lebar = window.innerWidth;
    let tinggi = window.innerHeight;
    const skala = Math.min(window.devicePixelRatio || 1, 2);

    const aturUkuran = () => {
      lebar = window.innerWidth;
      tinggi = window.innerHeight;
      canvas.width = Math.floor(lebar * skala);
      canvas.height = Math.floor(tinggi * skala);
      canvas.style.width = `${lebar}px`;
      canvas.style.height = `${tinggi}px`;
      ctx.setTransform(skala, 0, 0, skala, 0, 0);
    };
    aturUkuran();
    window.addEventListener('resize', aturUkuran, { passive: true });

    const jumlah = 42;
    const titik = Array.from({ length: jumlah }, (_, i) => ({
      x: Math.random() * lebar,
      y: Math.random() * tinggi,
      r: 1.3 + Math.random() * 2.8,
      vy: 14 + Math.random() * 24,
      ayun: 10 + Math.random() * 22,
      frek: 0.4 + Math.random() * 0.7,
      fase: Math.random() * Math.PI * 2,
      putih: i % 3 === 0,
      opasitas: 0.25 + Math.random() * 0.45,
    }));

    let waktuLama = performance.now();
    let idAnim;

    const gambar = (skrg) => {
      const dt = Math.min(0.05, Math.max(0.001, (skrg - waktuLama) / 1000));
      waktuLama = skrg;
      const t = skrg / 1000;

      ctx.clearRect(0, 0, lebar, tinggi);

      for (let i = 0; i < jumlah; i++) {
        const p = titik[i];
        p.y -= p.vy * dt;
        const posX = p.x + Math.sin(t * p.frek + p.fase) * p.ayun;

        if (p.y < -16) {
          p.y = tinggi + 16;
          p.x = Math.random() * lebar;
        }

        const kedip = 0.7 + 0.3 * Math.sin(t * 1.8 + p.fase);
        const alpha = p.opasitas * kedip;

        const grad = ctx.createRadialGradient(posX, p.y, 0, posX, p.y, p.r * 2.6);
        if (p.putih) {
          grad.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
          grad.addColorStop(0.45, `rgba(219, 234, 254, ${(alpha * 0.5).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(219, 234, 254, 0)');
        } else {
          grad.addColorStop(0, `rgba(147, 197, 253, ${alpha.toFixed(3)})`);
          grad.addColorStop(0.45, `rgba(59, 130, 246, ${(alpha * 0.55).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(37, 99, 235, 0)');
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(posX, p.y, p.r * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      idAnim = requestAnimationFrame(gambar);
    };

    idAnim = requestAnimationFrame(gambar);

    return () => {
      cancelAnimationFrame(idAnim);
      window.removeEventListener('resize', aturUkuran);
    };
  }, []);

  return (
    <canvas
      ref={refCanvas}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5] select-none"
    />
  );
}
