// Renders the Check (save) button while editing a subject row.
import React from 'react';

export default function CheckBtn({ onClick, disabled }) {
  return (
    <button type="button" className="st-btn st-btn--small st-btn--accent" onClick={onClick} disabled={disabled}>
      Save
    </button>
  );
}
