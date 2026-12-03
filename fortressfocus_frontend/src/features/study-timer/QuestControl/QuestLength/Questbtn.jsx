// Renders a minus or plus button used to adjust the study quest length.
import React from 'react';

export default function Questbtn({ label, ariaLabel, onClick, disabled }) {
  return (
    <button type="button" className="st-btn" aria-label={ariaLabel} onClick={onClick} disabled={disabled}>
      {label}
    </button>
  );
}
