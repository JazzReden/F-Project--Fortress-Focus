// Renders the Begin Quest primary button.
import React from 'react';

export default function Beginbtn({ onClick, disabled }) {
  return (
    <button type="button" className="st-btn st-btn--primary" onClick={onClick} disabled={disabled}>
      {disabled ? 'Starting...' : 'Begin Quest'}
    </button>
  );
}
