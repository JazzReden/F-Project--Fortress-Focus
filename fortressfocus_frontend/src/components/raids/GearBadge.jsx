import React from 'react';

/**
 * Small inline shield mark shown next to a piece of gear. There is no art asset for gear yet (see
 * backend.md: UserGear is just a name + which raid dropped it), so this is drawn in CSS/SVG rather
 * than left blank.
 */
export default function GearBadge({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" className="gear-badge">
      <path
        d="M8 1.5 13 3.5V7.3C13 10.4 10.9 13 8 14.5 5.1 13 3 10.4 3 7.3V3.5L8 1.5Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
