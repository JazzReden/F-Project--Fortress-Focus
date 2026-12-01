import React from 'react';
import BuildingIcon from '../castle/BuildingIcon';

/** Artwork with a caption. variant: 'banner' shows the Keep (login), 'star' the Wizard Tower (register). */
export default function AuthArt({ variant = 'banner', caption }) {
  return (
    <div className="auth-art__inner">
      <BuildingIcon code={variant === 'star' ? 'wizard-tower' : 'keep'} size={160} />
      <p className="art-caption">{caption}</p>
    </div>
  );
}
