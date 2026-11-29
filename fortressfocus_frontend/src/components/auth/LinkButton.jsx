import React from 'react';

/** A button that looks like a link (green by default, muted + underlined with `muted`). */
export default function LinkButton({ muted = false, className = '', ...props }) {
  return <button type="button" className={`link-button ${muted ? 'link-button--muted' : ''} ${className}`} {...props} />;
}
