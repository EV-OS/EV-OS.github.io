import React, { useId } from 'react';

export default function LogoEvos({ className = 'h-8 w-auto', variant = 'white' }) {
  const idUnik = useId().replace(/:/g, '');
  const idGrad = `gradEvos-${idUnik}`;

  return (
    <svg
      viewBox="0 0 200 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="EV-OS Official Logo"
    >
      {variant === 'gold' && (
        <defs>
          <linearGradient id={idGrad} x1="12" y1="10" x2="175" y2="182" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#D7B182" />
            <stop offset="42%" stopColor="#9C714F" />
            <stop offset="72%" stopColor="#65432D" />
            <stop offset="100%" stopColor="#C9A070" />
          </linearGradient>
        </defs>
      )}

      <g fill={variant === 'gold' ? `url(#${idGrad})` : 'currentColor'}>
        <path d="M23 10 H52 L60 22 H84.5 V14.5 H116.5 V22 H141 L149 10 H178 L163 33.5 H38.5 Z" />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M0 39 H38 L99 130 L80 158.5 L0 39 Z M27 53.5 H32.2 L80.2 125.5 H75 L27 53.5 Z"
        />
        <path d="M43 39 H159 L149.5 53.5 H79.5 L83.5 59 H146 L101 126.5 L73 84 H99.5 L104.8 92.5 L115 78.5 H69 Z" />
        <path d="M164 39 H200 L100 188.5 L82.5 162.5 Z" />
      </g>
    </svg>
  );
}
