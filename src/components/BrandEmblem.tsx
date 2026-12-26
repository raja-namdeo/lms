import React from 'react';

// Simple, clean circular Toppercompass emblem
export function BrandEmblem({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-label="Toppercompass"
      className={className}
    >
      <circle cx="18" cy="18" r="17" fill="#0B2545" />
      <circle cx="18" cy="18" r="12.5" stroke="#FFFFFF" strokeWidth="1.2" strokeOpacity="0.3" />
      <path d="M18 7.5L21.4 18L18 28.5L14.6 18L18 7.5Z" fill="#D97706" />
      <path d="M18 7.5L21.4 18H18V7.5Z" fill="#FBBF24" />
      <path d="M18 28.5L14.6 18H18V28.5Z" fill="#F1F5F9" />
      <circle cx="18" cy="18" r="2" fill="#0B2545" />
    </svg>
  );
}
