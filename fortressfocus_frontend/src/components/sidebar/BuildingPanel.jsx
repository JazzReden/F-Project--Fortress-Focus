import React from 'react';
import BuildingIcon from '../castle/BuildingIcon';
import { useGame } from '../../context/GameContext';
import BackButton from './BackButton';
import Icon from '../layout/Icon';
import { useAuth } from '../../context/AuthContext';

/**
 * Sidebar panel for a placed building. The Study Hall shows your knowledge and a Study button,
 * the Brewery a Start brewing button; both open their (coming soon) header pages.
 */
export default function BuildingPanel({ building }) {
  const { dispatch } = useGame();
  const { user } = useAuth();

  return (
    <div className="build-panel">
      <BackButton />
      <BuildingIcon code={building.code} size={96} className="building-icon--hero" />
      <p className="eyebrow">{building.category}</p>
      <h2 className="build-panel__title">{building.name}</h2>
      <p className="build-panel__summary">{building.summary}</p>
      <p className="build-panel__have">
        Level {building.level} &middot; HP {building.hp}/{building.maxHp}
      </p>

      {building.code === 'study-hall' && (
        <>
          <div className="build-panel__cost">
            <span className="build-panel__label">
              <Icon name="knowledge" size={16} />
              Knowledge
            </span>
            <span>{user.knowledge}</span>
          </div>
          <button type="button" className="btn btn--block btn--primary" onClick={() => dispatch({ type: 'NAVIGATE', page: 'timer' })}>
            Study
          </button>
        </>
      )}

      {building.code === 'brewery' && (
        <button type="button" className="btn btn--block btn--primary" onClick={() => dispatch({ type: 'NAVIGATE', page: 'brewery' })}>
          Start brewing
        </button>
      )}
    </div>
  );
}
