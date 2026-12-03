// Renders the Brewery navigation tab as an inert placeholder in the Study Timer header.
import React from 'react';

export default function Brewery() {
  return (
    <button type="button" className="st-nav-btn st-nav-btn--inert" aria-disabled="true" title="Brewery (coming soon)">
      Brewery
    </button>
  );
}
