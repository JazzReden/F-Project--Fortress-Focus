import React from 'react';

/** Temporary "coming soon" page used by the pages that are not built yet. */
export default function PlaceholderPage({ title }) {
  return (
    <main className="page-placeholder">
      <h2>{title}</h2>
      <p>Coming soon.</p>
    </main>
  );
}
