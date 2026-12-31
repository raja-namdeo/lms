import React from 'react';

interface Props {
  verified: boolean;
  size?: 'sm' | 'md';
}

// Human-verified icon (icons8 verified-account) shown at the right of article titles.
export function VerifiedIcon({ verified, size = 'sm' }: Props) {
  const dim = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  if (!verified) return null;
  return (
    <img
      src="https://img.icons8.com/color/96/verified-account--v1.png"
      alt="Human Verified"
      className={`${dim} shrink-0 opacity-90`}
      title="Human-Verified by Admin"
    />
  );
}
