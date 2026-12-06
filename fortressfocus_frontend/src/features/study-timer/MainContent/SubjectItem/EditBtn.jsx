// Renders the icon-only Edit button for a subject row.
import React from 'react';

export default function EditBtn({ onClick, disabled }) {
  return (
    <button
      type="button"
      className="st-btn st-btn--small st-btn--icon"
      onClick={onClick}
      disabled={disabled}
      aria-label="Edit subject"
      title="Edit"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z" />
      </svg>
    </button>
  );
}
