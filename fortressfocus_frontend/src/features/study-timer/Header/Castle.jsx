// Renders the Castle navigation tab as an inert placeholder in the Study Timer header.
import React from 'react';

export default function Castle() {
  return (
    <button type="button" className="st-nav-btn st-nav-btn--inert" aria-disabled="true" title="Castle (handled outside Study Timer)">
      Castle
    </button>
  );
}
