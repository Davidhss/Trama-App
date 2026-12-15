import React from 'react';

/** Marca Trama (mesmo símbolo da landing): três nós ligados, com o ponto de conversão em dourado. */
export const TramaMark: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <rect width="32" height="32" rx="9" fill="#141414" />
    <rect x=".5" y=".5" width="31" height="31" rx="8.5" fill="none" stroke="rgba(255,255,255,.22)" />
    <path
      d="M9.5 11H22.5M16 11V22.5M9.5 11L16 17.5L22.5 11"
      stroke="#fff"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
    <circle cx="9.5" cy="11" r="2.1" fill="#fff" />
    <circle cx="22.5" cy="11" r="2.1" fill="#fff" />
    <circle cx="16" cy="22.5" r="2.5" fill="#FFD43B" />
  </svg>
);

export const TramaLogo: React.FC<{ className?: string; markClassName?: string }> = ({
  className = 'text-[17px]',
  markClassName = 'h-6 w-6',
}) => (
  <span className={`inline-flex items-center gap-2 font-semibold tracking-[-0.035em] text-white ${className}`}>
    <TramaMark className={markClassName} />
    Trama
  </span>
);
