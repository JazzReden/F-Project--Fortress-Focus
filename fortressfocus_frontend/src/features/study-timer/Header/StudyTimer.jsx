// Renders the active Study Timer navigation tab in the Study Timer header.
import React from 'react';

export default function StudyTimer() {
  return (
    <button type="button" className="st-nav-btn st-nav-btn--active" aria-current="page">
      Study Timer
    </button>
  );
}
