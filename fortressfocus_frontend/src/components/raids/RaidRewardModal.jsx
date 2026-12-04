import React from 'react';
import { useGame } from '../../context/GameContext';
import Icon from '../layout/Icon';

/**
 * Results modal shown right after a raid is finished: Coins-only payout.
 */
export default function RaidRewardModal() {
  const { state, dismissRaidReward } = useGame();
  const reward = state.raids && state.raids.lastReward;
  if (!state.raidRewardCode || !reward || reward.raidCode !== state.raidRewardCode) return null;

  return (
    <div className="raid-reward-overlay" role="dialog" aria-modal="true" aria-label={`${reward.raidName} rewards`}>
      <div className="raid-reward">
        <p className="eyebrow">Raid cleared</p>
        <h2 className="raid-reward__title">{reward.raidName}</h2>
        <ul className="raid-reward__list">
          <li className="raid-reward__item">
            <Icon name="coins" size={18} />+{reward.rewardCoins} Coins
          </li>
        </ul>
        <button type="button" className="btn btn--primary btn--block" onClick={dismissRaidReward}>
          Continue
        </button>
      </div>
    </div>
  );
}
