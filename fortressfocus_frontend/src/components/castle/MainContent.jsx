import React from 'react';
import CastleGrid from './CastleGrid';

/** Left area of the castle page; holds the castle grid. */
export default function MainContent() {
  return (
    <section className="main-content">
      <CastleGrid />
    </section>
  );
}
