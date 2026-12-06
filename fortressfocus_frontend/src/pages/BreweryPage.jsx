import React, { useCallback, useEffect, useState } from 'react';
import { useGame } from '../context/GameContext';
import { useAuth } from '../context/AuthContext';
import { BOOST_PERCENT, boostedKnowledge, brewTonic, fetchBrewery } from '../api/breweryApi';
import { buildingIcon } from '../data/icons';
import Icon from '../components/layout/Icon';

/**
 * Brewery page: sacrifice wood and stone to brew a tonic. The next completed study quest earns
 * 50% more knowledge (rounded down to a whole number). One tonic waits at a time.
 */
export default function BreweryPage() {
  const { dispatch } = useGame();
  const { user, updateMaterials } = useAuth();
  const [brewery, setBrewery] = useState(null);
  const [error, setError] = useState('');
  const [brewing, setBrewing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await fetchBrewery();
      setBrewery(data);
      setError('');
      updateMaterials(data.materials);
    } catch (err) {
      setError(err.message || 'Could not load the Brewery.');
    }
  }, [updateMaterials]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleBrew() {
    setBrewing(true);
    setError('');
    try {
      const data = await brewTonic();
      setBrewery(data);
      updateMaterials(data.materials);
    } catch (err) {
      setError(err.message || 'Could not brew.');
      load(); // balances may have changed under us
    } finally {
      setBrewing(false);
    }
  }

  const woodCost = brewery?.woodCost ?? 0;
  const stoneCost = brewery?.stoneCost ?? 0;
  const percent = brewery?.boostPercent ?? BOOST_PERCENT;
  const active = Boolean(brewery?.boostActive);
  const shortWood = brewery && user.wood < woodCost;
  const shortStone = brewery && user.stone < stoneCost;
  const canBrew = brewery && !active && !shortWood && !shortStone && !brewing;

  return (
    <div className="castle-page defense-page">
      <div className="defense-page__inner">
        <button type="button" className="back-button brewery-back" onClick={() => dispatch({ type: 'NAVIGATE', page: 'castle' })}>
          <Icon name="back" size={10} />
          <span>Back to Castle</span>
        </button>

        <header className="raid-head">
          <div>
            <p className="eyebrow eyebrow--accent">Brewery</p>
            <h2 className="raid-title">Brew a Focus Tonic</h2>
          </div>
          <span className={`pill ${active ? 'pill--ready' : ''}`}>{active ? `Tonic ready · +${percent}% knowledge` : 'No tonic brewed'}</span>
        </header>

        <section className="brewery-card">
          <img src={buildingIcon('brewery')} alt="" className="brewery-card__icon" />
          <div className="brewery-card__body">
            <p className="brewery-card__text">
              Sacrifice wood and stone to brew a tonic. Your <strong>next completed study quest</strong> earns{' '}
              <strong>{percent}% more knowledge</strong>, rounded down to a whole number. Giving up a quest keeps the tonic.
            </p>

            {!brewery && !error && <p className="castle-note">Loading the Brewery...</p>}

            {brewery && (
              <>
                <ul className="build-panel__costs brewery-costs">
                  <li className={shortWood ? 'build-panel__cost build-panel__cost--short' : 'build-panel__cost'}>
                    <span className="build-panel__label">
                      <Icon name="woods" size={16} />
                      Wood
                    </span>
                    <span>
                      {woodCost} <span className="build-panel__have">(you have {user.wood})</span>
                    </span>
                  </li>
                  <li className={shortStone ? 'build-panel__cost build-panel__cost--short' : 'build-panel__cost'}>
                    <span className="build-panel__label">
                      <Icon name="stones" size={16} />
                      Stone
                    </span>
                    <span>
                      {stoneCost} <span className="build-panel__have">(you have {user.stone})</span>
                    </span>
                  </li>
                </ul>

                <p className="brewery-example">
                  Example: a 25 minute quest earns 25 knowledge, or <strong>{boostedKnowledge(25)}</strong> with the tonic.
                </p>

                <button type="button" className="btn btn--primary" disabled={!canBrew} onClick={handleBrew}>
                  {brewing ? 'Brewing...' : active ? 'Tonic ready' : shortWood || shortStone ? 'Not enough materials' : 'Brew tonic'}
                </button>
              </>
            )}

            {error && (
              <p className="build-panel__error" role="alert">
                {error}
              </p>
            )}
          </div>
        </section>

        <div className="defense-footer">
          <button type="button" className="btn" onClick={() => dispatch({ type: 'NAVIGATE', page: 'timer' })}>
            <Icon name="chevron" size={14} />
            Go to Study Hall
          </button>
        </div>
      </div>
    </div>
  );
}
