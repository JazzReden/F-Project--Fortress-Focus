import React from 'react';

// Small inline marks used on the Levels page. They draw with currentColor so the CSS decides the color.

export function CheckMark({ size = 18, strokeWidth = 2.4 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12.5 10 17.5 19 7.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** A check (or a cross) inside a ring: the "Met" mark on a requirement row. */
export function StatusRing({ ok, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
      {ok ? (
        <path d="M7.5 12.5 10.7 15.6 16.5 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M8.6 8.6 15.4 15.4M15.4 8.6 8.6 15.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      )}
    </svg>
  );
}

/** The final stage's emblem on the map: a castle gate. */
export function CastleMark({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
      <path d="M3 28V9h4v3h3V9h4v3h3V9h4v3h3V9h4v19h-9v-7a3.5 3.5 0 0 0-7 0v7H3Z" transform="translate(0 -2) scale(1 1.05)" />
      <path d="M13.5 28v-6.5a2.5 2.5 0 0 1 5 0V28h-5Z" fill="var(--panel)" transform="translate(0 -1)" />
    </svg>
  );
}

export function InfoMark({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 11v5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="7.6" r="1.1" fill="currentColor" />
    </svg>
  );
}

/** Three stars, `filled` of them lit. */
export function Stars({ filled, total = 3 }) {
  return (
    <span className="stars" role="img" aria-label={`${filled} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <svg key={i} width="16" height="16" viewBox="0 0 24 24" className={i < filled ? 'stars__star stars__star--on' : 'stars__star'} aria-hidden="true">
          <path d="m12 2.8 2.8 5.9 6.4.9-4.6 4.5 1.1 6.4L12 17.4l-5.7 3.1 1.1-6.4-4.6-4.5 6.4-.9L12 2.8Z" fill="currentColor" />
        </svg>
      ))}
    </span>
  );
}
