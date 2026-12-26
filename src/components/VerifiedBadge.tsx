import React from 'react';
import { Check } from 'lucide-react';

interface Props {
  verified: boolean;
  isAdmin: boolean;
  onToggle?: () => void;
  verifiedBy?: string;
  size?: 'sm' | 'md';
}

// Circular green human-verified checkmark badge. Only Admin users can toggle it.
export function VerifiedBadge({ verified, isAdmin, onToggle, verifiedBy, size = 'md' }: Props) {
  const dim = size === 'sm' ? 'w-5 h-5' : 'w-6 h-6';
  const iconDim = size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5';

  if (!verified && !isAdmin) return null;

  const title = verified
    ? `Human-Verified${verifiedBy ? ` by ${verifiedBy}` : ''}${isAdmin ? ' (click to unverify)' : ''}`
    : 'Mark as Human-Verified (Admin only)';

  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={!isAdmin || !onToggle}
      onClick={isAdmin && onToggle ? onToggle : undefined}
      className={`${dim} rounded-full inline-flex items-center justify-center shrink-0 transition border ${
        verified
          ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
          : 'bg-transparent border-slate-300 dark:border-slate-600 text-slate-400 hover:border-emerald-500 hover:text-emerald-600'
      } ${isAdmin ? 'cursor-pointer' : 'cursor-default'}`}
    >
      <Check className={iconDim} strokeWidth={3} />
    </button>
  );
}
