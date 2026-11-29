import React from 'react';

/** Placeholder icon: a small outlined box. Swap the body for a real icon set later. */
export default function Icon({ name, size = 14 }) {
  return <span className="icon" data-icon={name} style={{ width: size, height: size }} aria-hidden="true" />;
}
