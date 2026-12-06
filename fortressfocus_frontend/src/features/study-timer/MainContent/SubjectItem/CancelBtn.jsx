// Renders the Cancel button while editing a subject row.
import React from 'react';

export default function CancelBtn({ onClick, disabled }) {
  return (
    <button type="button" className="st-btn st-btn--small" onClick={onClick} disabled={disabled}>
      Cancel
    </button>
  );
}
