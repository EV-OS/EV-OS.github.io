import React, { useEffect, useRef, useState } from 'react';

/**
 * Scroll-choreographed reveal container with staggered spring-like deceleration
 */
export function Reveal({ children, delay = 0, className = '', yOffset = 28 }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: `${delay}ms`,
        transform: visible ? 'translate3d(0, 0, 0)' : `translate3d(0, ${yOffset}px, 0)`,
        opacity: visible ? 1 : 0,
      }}
      className={`transition-[transform,opacity] duration-[950ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[transform,opacity] ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Interactive dark metallic card with subtle pointer-tracking cobalt aura
 */
export function SpotlightCard({ children, className = '' }) {
  const cardRef = useRef(null);

  const handleMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMove}
      className={`spotlight-card relative overflow-hidden ${className}`}
    >
      {children}
    </div>
  );
}
