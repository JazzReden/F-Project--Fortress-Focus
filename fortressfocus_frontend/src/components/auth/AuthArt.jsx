import React from 'react';

/** Placeholder artwork with a caption. variant: 'banner' (crossed box) or 'star'. */
export default function AuthArt({ variant = 'banner', caption }) {
  return (
    <div className="auth-art__inner">
      <div className={variant === 'star' ? 'art-star' : 'art-banner'} role="img" aria-label="Placeholder artwork" />
      <p className="art-caption">{caption}</p>
    </div>
  );
}
