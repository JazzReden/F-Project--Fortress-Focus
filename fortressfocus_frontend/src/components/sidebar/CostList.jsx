import React from 'react';
import { COST_LABELS } from '../../data/gameData';

/** Right-aligned list of a building's costs, e.g. "140 Coins". Skips empty costs. */
export default function CostList({ cost }) {
  const entries = Object.keys(COST_LABELS).filter((key) => cost[key]);
  return (
    <ul className="cost-list">
      {entries.map((key) => (
        <li key={key}>
          {cost[key]} {COST_LABELS[key]}
        </li>
      ))}
    </ul>
  );
}
