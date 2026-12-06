// Renders the static decorative Tome book panel on the right side of the Setup screen.
import React from 'react';

export default function Tome() {
  return (
    <aside className="st-panel st-tome" aria-label="Study Tome">
      <span className="st-corner st-corner--tl" />
      <span className="st-corner st-corner--tr" />
      <span className="st-corner st-corner--bl" />
      <span className="st-corner st-corner--br" />

      <div className="st-tome-book">
        <p className="st-eyebrow">Scholar&apos;s Tome</p>
        <h2 className="st-tome-title">Laws of Focus</h2>
        <p className="st-muted">
          Choose a subject, set your quest length, and stay locked in until the hourglass runs dry.
        </p>
        <p className="st-muted">
          Completed sessions turn real study minutes into Knowledge for your fortress. Interrupted quests earn nothing.
        </p>
      </div>
    </aside>
  );
}
