// Displays how many study quests the player has completed out of today's daily limit.
import React from 'react';

export default function Progress({ completedToday, dailyLimit }) {
  return (
    <div className="st-progress">
      <strong>
        {completedToday} / {dailyLimit}
      </strong>{' '}
      quests today
    </div>
  );
}
