import React from 'react';
import BuildingIcon from '../castle/BuildingIcon';
import { useGame } from '../../context/GameContext';
import BackButton from './BackButton';

/**
 * Sidebar panel for an unequipped building. If its category has an empty slot, one button places it
 * there. If all slots of the category are full, it lists the placed buildings to swap with.
 */
export default function StoredBuildingPanel({ stored }) {
  const { state, equip } = useGame();
  const sameCategory = state.castle.slots.filter((s) => s.category === stored.category);
  const hasEmpty = sameCategory.some((s) => !s.building);
  const placed = sameCategory.filter((s) => s.building);

  return (
    <div className="build-panel">
      <BackButton />
      <BuildingIcon code={stored.code} size={96} className="building-icon--hero" />
      <p className="eyebrow">Unequipped &middot; {stored.category}</p>
      <h2 className="build-panel__title">{stored.name}</h2>
      <p className="build-panel__summary">{stored.summary}</p>
      <p className="build-panel__have">
        Level {stored.level} &middot; HP {stored.hp}/{stored.maxHp}{stored.statLabel ? ` · ${stored.statLabel}` : ''}
      </p>
      {stored.produces && <p className="build-panel__have">Produces nothing while it is unequipped.</p>}

      {state.castleError && (
        <p className="build-panel__error" role="alert">
          {state.castleError}
        </p>
      )}

      {hasEmpty ? (
        <button type="button" className="btn btn--block btn--primary" disabled={state.building} onClick={() => equip(stored.storedId)}>
          {state.building ? 'Placing...' : 'Place in an empty slot'}
        </button>
      ) : (
        <>
          <p className="build-panel__summary">All {stored.category} slots are full. Swap with one of these:</p>
          {placed.map((slot) => (
            <button
              key={slot.id}
              type="button"
              className="btn btn--block"
              disabled={state.building}
              onClick={() => equip(stored.storedId, slot.id)}
            >
              Swap with {slot.building.name}
            </button>
          ))}
        </>
      )}
    </div>
  );
}
