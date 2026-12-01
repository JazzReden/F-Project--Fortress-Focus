import React from 'react';
import BuildingIcon from '../castle/BuildingIcon';
import { useGame } from '../../context/GameContext';
import BackButton from './BackButton';
import Icon from '../layout/Icon';
import { useAuth } from '../../context/AuthContext';

/**
 * Sidebar panel for a placed building. The Study Hall shows your knowledge and a Study button,
 * the Brewery a Start brewing button; both open their (coming soon) header pages.
 * Defense and resource buildings can be unequipped (moved to the build menu's Unequipped list).
 * Quarries and Lumber Huts also show their output and storage.
 */
export default function BuildingPanel({ building }) {
  const { state, dispatch, unequip } = useGame();
  const { user } = useAuth();
  const production = state.castle.production;
  const isStone = building.produces === 'stone';
  const slot = state.castle.slots.find((s) => s.building && s.building.buildingId === building.buildingId);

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

      {building.produces && (
        <div className="build-panel__facts">
          <div className="build-panel__cost">
            <span className="build-panel__label">
              <Icon name={isStone ? 'stone' : 'wood'} size={16} />
              Produces
            </span>
            <span>
              {building.perMinute} {building.produces} / minute
            </span>
          </div>
          <div className="build-panel__cost">
            <span className="build-panel__label">Storage ({building.produces})</span>
            <span>
              {isStone ? user.stone : user.wood} / {isStone ? production.stoneCap : production.woodCap}
            </span>
          </div>
          <p className="build-panel__have">Collected automatically. Storage is 250 per {building.name}.</p>
        </div>
      )}

      {state.castleError && (
        <p className="build-panel__error" role="alert">
          {state.castleError}
        </p>
      )}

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

      {building.canUnequip && slot && (
        <button type="button" className="btn btn--block" disabled={state.building} onClick={() => unequip(slot.id)}>
          {state.building ? 'Working...' : 'Unequip'}
        </button>
      )}
    </div>
  );
}
