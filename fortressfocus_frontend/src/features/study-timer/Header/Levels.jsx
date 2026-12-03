// Renders the Levels navigation tab as an inert placeholder in the Study Timer header.
import React from 'react';

export default function Levels() {
  return (
    <button type="button" className="st-nav-btn st-nav-btn--inert" aria-disabled="true" title="Levels (coming soon)">
      Levels
    </button>
  );
}
