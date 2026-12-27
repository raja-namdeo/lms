import React from 'react';

// Minimalist monochrome circular compass emblem
export function BrandEmblem({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      aria-label="Toppercompass"
      className={className}
    >
      <circle cx="50" cy="50" r="46" fill="#0A0A0A" />
      <path
        d="M68.5 28.5C70.6 27.6 72.4 29.4 71.5 31.5L59.8 59.8L31.5 71.5C29.4 72.4 27.6 70.6 28.5 68.5L40.2 40.2L68.5 28.5Z"
        fill="#FFFFFF"
      />
      <circle cx="50" cy="50" r="7.5" fill="#0A0A0A" />
    </svg>
  );
}
