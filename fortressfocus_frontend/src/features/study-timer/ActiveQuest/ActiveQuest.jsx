// Renders the Active Quest screen with the mm:ss countdown, Pause/Resume, and Give Up confirmation.
import React, { useState } from 'react';

function formatCountdown(totalSeconds) {
  const safeSeconds = Math.max(0, totalSeconds);
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function ActiveQuest({ subjectName, secondsLeft, isRunning, onTogglePause, onGiveUp, disabled }) {
  const [confirmingGiveUp, setConfirmingGiveUp] = useState(false);

  return (
    <section className="st-center-card" aria-label="Active study quest">
      <span className="st-corner st-corner--tl" />
      <span className="st-corner st-corner--tr" />
      <span className="st-corner st-corner--bl" />
      <span className="st-corner st-corner--br" />

      <p className="st-eyebrow">Active Quest</p>
      <h1 className="st-heading">{subjectName}</h1>

      <div className="st-countdown" aria-live="off">
        {formatCountdown(secondsLeft)}
      </div>

      <p className="st-muted">{isRunning ? 'Stay focused until the timer finishes.' : 'Quest paused.'}</p>

      <div className="st-actions-row">
        <button type="button" className="st-btn st-btn--primary" onClick={onTogglePause} disabled={disabled}>
          {isRunning ? 'Pause' : 'Resume'}
        </button>
        <button
          type="button"
          className="st-btn st-btn--danger"
          onClick={() => setConfirmingGiveUp(true)}
          disabled={disabled}
        >
          Give Up
        </button>
      </div>

      {confirmingGiveUp && (
        <div className="st-confirm-box" role="alertdialog" aria-label="Confirm give up">
          <p className="st-error">Are you sure? You won&apos;t earn any Knowledge.</p>
          <div className="st-actions-row">
            <button type="button" className="st-btn st-btn--danger" onClick={onGiveUp} disabled={disabled}>
              Yes, Give Up
            </button>
            <button
              type="button"
              className="st-btn"
              onClick={() => setConfirmingGiveUp(false)}
              disabled={disabled}
            >
              Keep Studying
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
