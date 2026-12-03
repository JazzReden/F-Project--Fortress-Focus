// Displays the Study Hall sub-header with the player's Knowledge and Day Streak chips.
import React from 'react';

export default function Header({ knowledge, streak }) {
  return (
    <header className="st-header">
      <div className="st-eyebrow">Study Hall</div>
      <div className="st-chips">
        <div className="st-chip">
          <span className="st-chip-label">Knowledge</span>
          <strong>{knowledge}</strong>
        </div>
        <div className="st-chip">
          <span className="st-chip-label">Day Streak</span>
          <strong>{streak}d</strong>
        </div>
      </div>
    </header>
  );
}
