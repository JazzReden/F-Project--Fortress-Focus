import React, { useEffect } from 'react';
import { useGame } from '../context/GameContext';
import Icon from '../components/layout/Icon';
import { buildingIcon } from '../data/icons';

const DEFENSE_CODES = ['archer-tower', 'crossbow-tower', 'wizard-tower', 'tesla-tower', 'ballista'];

/**
 * Defense page: shows the defense structures currently deployed on the castle
 * (Archer Tower, Wizard Tower, Crossbow Tower, Ballista, Tesla Tower) and their combined
 * power, or the weak lone Wizard fallback when no defense structures are placed.
 */
export default function DefensePage() {
  const { state, dispatch, loadCastle, loadRaids } = useGame();
  const { castle, castleStatus, castleError, raids } = state;

  useEffect(() => {
    if (!raids) loadRaids({ silent: true });
  }, [raids, loadRaids]);

  if (!castle) {
    return (
      <div className="castle-page defense-page">
        <div className="defense-page__inner">
          {castleStatus === 'loading' ? (
            <p className="castle-note">Loading your castle defenses...</p>
          ) : (
            <div className="castle-note">
              <p>{castleError || 'Could not load your castle.'}</p>
              <button type="button" className="btn" onClick={loadCastle}>
                Try again
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const defenseSlots = castle.slots.filter((s) => s.category === 'defense');
  const equipped = defenseSlots.filter((s) => s.building);
  const storedDefense = (castle.stored || []).filter((b) => b.category === 'defense');
  const defenseOptions = (castle.options || []).filter((o) => o.category === 'defense');

  const dpsOf = (b) => {
    const match = b.statLabel && b.statLabel.match(/(\d+)/);
    return match ? Number(match[1]) : 0;
  };
  const totalDps = equipped.reduce((sum, s) => sum + dpsOf(s.building), 0);
  const usingWizard = equipped.length === 0;
  const effectiveDps = usingWizard ? 5 : totalDps;
  const nextRaid = raids?.stages?.find((s) => !s.cleared) || raids?.stages?.[raids.stages.length - 1] || null;
  const readyForNext = nextRaid ? effectiveDps >= (nextRaid.requiredDps ?? 5) : true;

  return (
    <div className="castle-page defense-page">
      <div className="defense-page__inner">
        <header className="raid-head">
          <div>
            <p className="eyebrow eyebrow--accent">Castle Defense</p>
            <h2 className="raid-title">
              {usingWizard ? 'Lone Wizard (Fallback)' : 'Active Defense Structures'}
            </h2>
          </div>
          <div className="raid-map__stats">
            <span className={`pill ${usingWizard ? 'pill--warn' : ''}`}>
              {usingWizard ? '5 dps · Weak' : `${equipped.length} / ${defenseSlots.length} towers · ${totalDps} dps`}
            </span>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => dispatch({ type: 'NAVIGATE', page: 'castle' })}
            >
              Manage on Castle
            </button>
          </div>
        </header>

        {nextRaid && (
          <div className={`defense-readiness ${readyForNext ? 'defense-readiness--ok' : 'defense-readiness--warn'}`}>
            <div>
              <p className="eyebrow">Next Raid Milestone</p>
              <strong>
                Raid {nextRaid.sequence} · {nextRaid.name} requires {nextRaid.requiredDps ?? 5} dps
              </strong>
              <span>
                {readyForNext
                  ? `Your current defense (${effectiveDps} dps) is strong enough to challenge this raid.`
                  : `Your current defense (${effectiveDps} dps) is too weak — build or upgrade towers on your Castle to reach ${nextRaid.requiredDps} dps.`}
              </span>
            </div>
            <button
              type="button"
              className="btn"
              onClick={() => dispatch({ type: 'NAVIGATE', page: readyForNext ? 'levels' : 'castle' })}
            >
              {readyForNext ? 'Go to Raid' : 'Upgrade on Castle'}
            </button>
          </div>
        )}

        {usingWizard ? (
          <div className="defense-fallback">
            <div>
              <p className="eyebrow">No Defense Structures Placed</p>
              <h3>Only your Wizard is left to defend</h3>
              <p>
                Your castle currently has no defense structures placed in its defense slots, so only a lone
                Wizard (<strong>5 dps</strong>) stands watch. He is not very strong and takes heavy damage during
                raids. Build an <strong>Archer Tower</strong>, <strong>Wizard Tower</strong>,{' '}
                <strong>Crossbow Tower</strong>, <strong>Ballista</strong>, or <strong>Tesla Tower</strong> on your
                Castle to replace him and clear raids faster.
              </p>
            </div>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => dispatch({ type: 'NAVIGATE', page: 'castle' })}
            >
              Build on Castle
            </button>
          </div>
        ) : (
          <section className="defense-section">
            <p className="eyebrow">Deployed on Castle Walls</p>
            <div className="defense-grid">
              {equipped.map((slot) => {
                const b = slot.building;
                return (
                  <article key={slot.id} className="defense-card">
                    <div className="defense-card__head">
                      <img src={buildingIcon(b.code)} alt={b.name} className="defense-card__icon" />
                      <div>
                        <h3>{b.name}</h3>
                        <span className="defense-card__meta">
                          {slot.id} · Level {b.level} / {b.maxLevel}
                        </span>
                      </div>
                    </div>
                    <p className="defense-card__summary">{b.summary}</p>
                    <div className="defense-card__stats">
                      <span className="pill">{b.statLabel || `${dpsOf(b)} dps`}</span>
                      <span className="pill">
                        HP {b.hp} / {b.maxHp}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        <section className="defense-section">
          <p className="eyebrow">Available Defense Structures</p>
          <div className="defense-roster">
            {DEFENSE_CODES.map((code) => {
              const option = defenseOptions.find((o) => o.code === code);
              const deployedSlot = equipped.find((s) => s.building.code === code);
              const storedCopy = storedDefense.find((s) => s.code === code);
              const status = deployedSlot
                ? `Deployed (${deployedSlot.id} · Lv ${deployedSlot.building.level})`
                : storedCopy
                  ? `In storage (Lv ${storedCopy.level})`
                  : 'Not built yet';
              return (
                <div key={code} className="defense-roster__row">
                  <img src={buildingIcon(code)} alt={option?.name || code} className="defense-roster__icon" />
                  <div className="defense-roster__info">
                    <strong>{option?.name || code}</strong>
                    <span>{option?.summary || ''}</span>
                  </div>
                  <div className="defense-roster__right">
                    <span className="pill">{option?.statLabel || ''}</span>
                    <span className={`defense-roster__status ${deployedSlot ? 'defense-roster__status--on' : ''}`}>
                      {status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="defense-footer">
          <button
            type="button"
            className="btn"
            onClick={() => dispatch({ type: 'NAVIGATE', page: 'levels' })}
          >
            <Icon name="chevron" size={14} />
            Go to Raids (Levels)
          </button>
        </div>
      </div>
    </div>
  );
}
