import React, { useEffect, useState } from 'react';
import { useGame } from '../../context/GameContext';
import BackButton from './BackButton';
import PanelHeader from './PanelHeader';
import CostRows, { canAfford } from './CostRows';
import Icon from '../layout/Icon';
import { useAuth } from '../../context/AuthContext';
import { BOOST_PERCENT, fetchBrewery } from '../../api/breweryApi';

/** One stat line. With `next`, it shows the change an upgrade would make: "10 dps -> 12 dps". */
function Fact({ label, value, next }) {
  return (
    <div className="build-panel__cost">
      <span className="build-panel__label">{label}</span>
      <span>
        {value}
        {next !== undefined && next !== value && <span className="build-panel__next"> &rarr; {next}</span>}
      </span>
    </div>
  );
}

/** Brewery line for the sidebar: is a tonic waiting for the next study quest? Hidden if it cannot be loaded. */
function BreweryStatus() {
  const [active, setActive] = useState(null);
  useEffect(() => {
    let cancelled = false;
    fetchBrewery()
      .then((data) => {
        if (!cancelled) setActive(data.boostActive);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  if (active === null) return null;
  return (
    <div className="build-panel__cost">
      <span className="build-panel__label">Tonic</span>
      <span>{active ? `Ready (+${BOOST_PERCENT}% next quest)` : 'None brewed'}</span>
    </div>
  );
}

/**
 * Sidebar panel for a placed building: level, HP, damage (defense) or output and storage (resource),
 * an Upgrade section with the next level's stats and cost. The Unequip button sits in the header.
 * The Study Hall shows your knowledge and a Study button; the Brewery shows whether a tonic is
 * waiting and a Start brewing button. Both open their pages. Core and special buildings stay at level 1.
 */
export default function BuildingPanel({ building }) {
  const { state, dispatch, unequip, upgrade } = useGame();
  const { user } = useAuth();
  const slot = state.castle.slots.find((s) => s.building && s.building.buildingId === building.buildingId);
  const next = building.next;
  const affordable = building.upgradeCost ? canAfford(building.upgradeCost, user) : false;

  return (
    <div className="build-panel">
      <BackButton />
      <PanelHeader
        code={building.code}
        type={building.category}
        name={building.name}
        action={
          building.canUnequip && slot ? (
            <button type="button" className="btn btn--small" disabled={state.building} onClick={() => unequip(slot.id)}>
              {state.building ? 'Working...' : 'Unequip'}
            </button>
          ) : null
        }
      />

      {state.castleError && (
        <p className="build-panel__error" role="alert">
          {state.castleError}
        </p>
      )}

      <p className="build-panel__summary">{building.summary}</p>

      <div className="build-panel__facts">
        {building.maxLevel > 1 && <Fact label="Level" value={`${building.level} / ${building.maxLevel}`} next={next ? `${next.level} / ${building.maxLevel}` : undefined} />}
        <Fact label="HP" value={`${building.hp} / ${building.maxHp}`} next={next ? `${next.maxHp}` : undefined} />
        {building.statLabel && <Fact label="Damage" value={building.statLabel} next={next?.statLabel} />}
        {building.produces && <Fact label={`Produces ${building.produces}`} value={`${building.perMinute} / min`} next={next ? `${next.perMinute} / min` : undefined} />}
        {building.produces && <Fact label="Storage" value={building.storage} next={next ? next.storage : undefined} />}
      </div>
      {building.produces && <p className="build-panel__have">Collected automatically. Each level adds 50% output and storage.</p>}

      {building.upgradeCost && slot && (
        <div className="build-panel__upgrade">
          <p className="eyebrow">Upgrade to level {next.level}</p>
          <CostRows cost={building.upgradeCost} />
          <button type="button" className="btn btn--block btn--primary" disabled={!affordable || state.building} onClick={() => upgrade(slot.id)}>
            {state.building ? 'Upgrading...' : affordable ? 'Upgrade' : 'Not enough materials'}
          </button>
        </div>
      )}
      {!building.upgradeCost && building.maxLevel > 1 && <p className="build-panel__have">Max level reached.</p>}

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
        <>
          <BreweryStatus />
          <button type="button" className="btn btn--block btn--primary" onClick={() => dispatch({ type: 'NAVIGATE', page: 'brewery' })}>
            Start brewing
          </button>
        </>
      )}
    </div>
  );
}
