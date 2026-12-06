import React from 'react';
import { useGame } from '../../context/GameContext';
import Icon from '../layout/Icon';
import CompleteArt from './CompleteArt';
import { clockTime, flavorOf, formatClock } from './raidFlavor';

/**
 * The results screen. Before claiming (`claimed` false) the raid has run its full length: the
 * Coin reward shown is what it will pay, and Claim Rewards collects it. After claiming it shows
 * the updated Coin total, and Back to Levels returns to the map.
 */
export default function RaidComplete({ raids, stage, startedAtMs, claimed, unlockedNext, autoSaving = false }) {
  const { state, completeRaid, dismissRaidReward } = useGame();
  const flavor = flavorOf(stage);
  const next = raids.stages.find((s) => s.sequence === stage.sequence + 1) || null;
  const rewardCoins = stage.rewardCoins ?? 0;

  const defense = raids.defense;
  const structures = defense?.structures || [];
  const usingWizard = !defense || defense.usingFallbackWizard || structures.length === 0;

  const coinsAfter = claimed ? raids.materials.coins : raids.materials.coins + rewardCoins;
  const completedAt = startedAtMs ? startedAtMs + stage.durationSeconds * 1000 : null;
  const willUnlock = claimed ? unlockedNext : Boolean(next && next.locked);

  return (
    <div className="raid-complete">
      <div className="raid-complete__art">
        <CompleteArt defense={defense} />
      </div>

      <div className="raid-complete__body">
        <p className="eyebrow eyebrow--accent">Raid complete</p>
        <h2 className="raid-complete__title">{flavor.victory}</h2>
        <p className="raid-complete__sub">
          Raid {stage.sequence} · {stage.name}
        </p>

        <div className="raid-complete__tiles">
          <div className="raid-tile">
            <span className="eyebrow">Duration</span>
            <strong>{formatClock(stage.durationSeconds)}</strong>
          </div>
          <div className="raid-tile">
            <span className="eyebrow">Completed at</span>
            <strong>{clockTime(completedAt)}</strong>
          </div>
        </div>

        <div className="raid-xp">
          <p className="raid-xp__gain raid-coin-gain">
            <Icon name="coins" size={38} />
            +{rewardCoins} Coins
          </p>
          <p className="raid-xp__sub">
            {usingWizard
              ? `Defended by Lone Wizard (Weak · ${defense?.fallbackWizardDps ?? 5} dps)`
              : `Defended by ${structures.map((s) => s.name).join(', ')} (${defense.totalDps} dps)`}
          </p>

          <div className="raid-xp__loot">
            <div>
              <strong>{coinsAfter}</strong>
              <span>Total Coins</span>
            </div>
            <div className="raid-xp__next">
              {next ? (
                <>
                  <strong>Raid {next.sequence}</strong>
                  <span>{willUnlock ? (claimed ? 'Now unlocked' : 'Unlocks when you claim') : 'Available'}</span>
                </>
              ) : (
                <>
                  <strong>Final raid</strong>
                  <span>Campaign cleared</span>
                </>
              )}
            </div>
          </div>
        </div>

        <p className="raid-complete__note">
          {claimed
            ? 'Coins have been added to your castle treasury.'
            : autoSaving
              ? 'Recording victory and adding Coins to your castle treasury...'
              : 'Could not save automatically yet — tap below to retry.'}
        </p>
        {state.raidActionError && <p className="build-panel__error">{state.raidActionError}</p>}

        {claimed ? (
          <button type="button" className="btn btn--primary btn--block raid-cta" onClick={dismissRaidReward}>
            Back to Levels
          </button>
        ) : (
          <button
            type="button"
            className="btn btn--primary btn--block raid-cta"
            disabled={state.raidBusy || autoSaving}
            onClick={() => completeRaid(stage.code, { startedAtMs, unlockedNext: willUnlock })}
          >
            {state.raidBusy || autoSaving ? 'Saving Victory...' : 'Retry Claim Rewards'}
          </button>
        )}
      </div>
    </div>
  );
}
