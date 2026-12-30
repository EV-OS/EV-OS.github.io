import React, { useEffect, useRef } from 'react';

/**
 * Ultra-lightweight 60fps 2D Canvas Studio Light Motes for Accepted Screen:
 * Renders 40 soft out-of-focus Royal Cobalt & Chrome Silver bokeh particles
 * drifting gently upward through the dark studio air around & over the periphery.
 */
export default function AcceptedAmbientMotes() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      canvas.width = Math.floor(vw * dpr);
      canvas.height = Math.floor(vh * dpr);
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const count = 42;
    const motes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * vw,
      y: Math.random() * vh,
      r: 1.3 + Math.random() * 2.8,
      vy: 14 + Math.random() * 24, // px per sec upward
      swayAmp: 10 + Math.random() * 22,
      swayFreq: 0.4 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
      isSilver: i % 3 === 0,
      baseAlpha: 0.25 + Math.random() * 0.45,
    }));

    let lastTime = performance.now();
    let rafId;

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const t = now / 1000;

      ctx.clearRect(0, 0, vw, vh);

      for (let i = 0; i < count; i++) {
        const m = motes[i];
        m.y -= m.vy * dt;
        const curX = m.x + Math.sin(t * m.swayFreq + m.phase) * m.swayAmp;

        if (m.y < -16) {
          m.y = vh + 16;
          m.x = Math.random() * vw;
        }

        const twinkle = 0.7 + 0.3 * Math.sin(t * 1.8 + m.phase);
        const alpha = m.baseAlpha * twinkle;

        const grad = ctx.createRadialGradient(curX, m.y, 0, curX, m.y, m.r * 2.6);
        if (m.isSilver) {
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
        ctx.arc(curX, m.y, m.r * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="accepted-ambient-motes"
      className="pointer-events-none fixed inset-0 z-[5] select-none"
    />
  );
}
