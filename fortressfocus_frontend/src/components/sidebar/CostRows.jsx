import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { COST_LABELS } from '../../data/gameData';
import Icon from '../layout/Icon';

// Which balance on the signed-in user pays each cost key.
export const BALANCE_KEY = { coins: 'coins', knowledge: 'knowledge', stones: 'stone', woods: 'wood' };

/** True when the player has every material of the cost. */
export function canAfford(cost, user) {
  return Object.keys(COST_LABELS).every((key) => !cost[key] || (user[BALANCE_KEY[key]] ?? 0) >= cost[key]);
}

/** One row per material the cost needs: icon, label, amount and "(you have N)"; red when short. */
export default function CostRows({ cost }) {
  const { user } = useAuth();
  const keys = Object.keys(COST_LABELS).filter((key) => cost[key]);
  return (
    <ul className="build-panel__costs">
      {keys.map((key) => {
        const have = user[BALANCE_KEY[key]] ?? 0;
        return (
          <li key={key} className={have < cost[key] ? 'build-panel__cost build-panel__cost--short' : 'build-panel__cost'}>
            <span className="build-panel__label">
              <Icon name={key} size={16} />
              {COST_LABELS[key]}
            </span>
            <span>
              {cost[key]} <span className="build-panel__have">(you have {have})</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
