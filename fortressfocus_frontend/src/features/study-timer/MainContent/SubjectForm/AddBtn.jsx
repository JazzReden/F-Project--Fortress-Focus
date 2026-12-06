// Renders the Add Subject button inside the SubjectForm.
import React from 'react';

export default function AddBtn({ disabled }) {
  return (
    <button type="submit" className="st-btn st-btn--primary" disabled={disabled}>
      Add
    </button>
  );
}
