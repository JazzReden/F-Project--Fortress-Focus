// Renders the icon-only Delete button for a subject row.
import React from 'react';

export default function DeleteBtn({ onClick, disabled }) {
  return (
    <button
      type="button"
      className="st-btn st-btn--small st-btn--icon st-btn--danger"
      onClick={onClick}
      disabled={disabled}
      aria-label="Delete subject"
      title="Delete"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 6h18" />
        <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
        <path d="M10 11v6" />
        <path d="M14 11v6" />
      </svg>
    </button>
  );
}
