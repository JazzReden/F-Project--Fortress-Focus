// Renders the Quest Complete screen showing Knowledge earned and the Claim Reward button.
import React from 'react';

export default function QuestComplete({ subjectName, earnedKnowledge, boostBonus = 0, onClaimReward }) {
  return (
    <section className="st-center-card" aria-label="Quest complete">
      <span className="st-corner st-corner--tl" />
      <span className="st-corner st-corner--tr" />
      <span className="st-corner st-corner--bl" />
      <span className="st-corner st-corner--br" />

      <p className="st-eyebrow">Quest Complete</p>
      <h1 className="st-heading">{subjectName}</h1>

      <div className="st-reward-badge">+{earnedKnowledge} Knowledge</div>
      {boostBonus > 0 && <p className="st-muted">Includes +{boostBonus} from your Brewery tonic.</p>}

      <p className="st-muted">Your focused study session is complete. Claim your Knowledge to return to the Study Hall.</p>

      <button type="button" className="st-btn st-btn--primary" onClick={onClaimReward}>
        Claim Reward
      </button>
    </section>
  );
}
