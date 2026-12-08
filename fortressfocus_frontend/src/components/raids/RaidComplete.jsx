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
  const { state, dispatch, completeRaid, dismissRaidReward } = useGame();
  const flavor = flavorOf(stage);
  const next = raids.stages.find((s) => s.sequence === stage.sequence + 1) || null;

  const defense = raids.defense;
  const structures = defense?.structures || [];
  const usingWizard = !defense || defense.usingFallbackWizard || structures.length === 0;
  const totalDps = defense?.totalDps ?? 5;
  const reward = claimed ? raids.lastReward : null;
  const requiredDps = reward?.requiredDps ?? stage.requiredDps ?? 5;
  const defenderDps = reward?.defenderDps ?? totalDps;
  const victory = claimed ? reward?.victory !== false : totalDps >= requiredDps;
  const rewardCoins = victory ? (reward?.rewardCoins ?? stage.rewardCoins ?? 0) : 0;

  const coinsAfter = claimed ? raids.materials.coins : raids.materials.coins + rewardCoins;
  const completedAt = startedAtMs ? startedAtMs + stage.durationSeconds * 1000 : null;
  const willUnlock = victory && (claimed ? unlockedNext : Boolean(next && next.locked));

  const goUpgradeDefense = () => {
    dismissRaidReward();
    dispatch({ type: 'NAVIGATE', page: 'castle' });
  };

  return (
    <div className="raid-complete">
      <div className="raid-complete__art">
        <CompleteArt defense={defense} defeat={!victory} />
      </div>

      <div className="raid-complete__body">
        <p className={`eyebrow ${victory ? 'eyebrow--accent' : 'eyebrow--warn'}`}>
          {victory ? 'Raid complete' : 'Raid failed'}
        </p>
        <h2 className="raid-complete__title">{victory ? flavor.victory : 'Defense Overwhelmed.'}</h2>
        <p className="raid-complete__sub">
          Raid {stage.sequence} · {stage.name}
        </p>

        <div className="raid-complete__tiles">
          <div className="raid-tile">
            <span className="eyebrow">Duration</span>
            <strong>{formatClock(stage.durationSeconds)}</strong>
          </div>
          <div className="raid-tile">
            <span className="eyebrow">{victory ? 'Completed at' : 'Ended at'}</span>
            <strong>{clockTime(completedAt)}</strong>
          </div>
        </div>

        <div className="raid-xp">
          <p className={`raid-xp__gain raid-coin-gain ${!victory ? 'raid-coin-gain--defeat' : ''}`}>
            <Icon name="coins" size={38} />
            +{rewardCoins} Coins
          </p>
          <p className="raid-xp__sub">
            {victory
              ? usingWizard
                ? `Defended by Lone Wizard (Weak · ${defense?.fallbackWizardDps ?? 5} dps)`
                : `Defended by ${structures.map((s) => s.name).join(', ')} (${defenderDps} dps)`
              : `Your ${defenderDps} dps defense was overwhelmed (${requiredDps} dps needed to clear ${stage.name}).`}
          </p>

          <div className="raid-xp__loot">
            <div>
              <strong>{coinsAfter}</strong>
              <span>Total Coins</span>
            </div>
            <div className={victory ? 'raid-xp__next' : 'raid-xp__next raid-xp__next--warn'}>
              {victory ? (
                next ? (
                  <>
                    <strong>Raid {next.sequence}</strong>
                    <span>{willUnlock ? (claimed ? 'Now unlocked' : 'Unlocks when you claim') : 'Available'}</span>
                  </>
                ) : (
                  <>
                    <strong>Final raid</strong>
                    <span>Campaign cleared</span>
                  </>
                )
              ) : (
                <>
                  <strong>{defenderDps} / {requiredDps} dps</strong>
                  <span>Build or upgrade towers to win</span>
                </>
              )}
            </div>
          </div>
        </div>

        <p className="raid-complete__note">
          {claimed
            ? victory
              ? 'Coins have been added to your castle treasury.'
              : `No Coins were earned and ${stage.name} was not cleared. Upgrade your castle defenses before trying again.`
            : autoSaving
              ? victory
                ? 'Recording victory and adding Coins to your castle treasury...'
                : 'Recording raid result...'
              : 'Could not save automatically yet — tap below to retry.'}
        </p>
        {state.raidActionError && <p className="build-panel__error">{state.raidActionError}</p>}

        {claimed ? (
          victory ? (
            <button type="button" className="btn btn--primary btn--block raid-cta" onClick={dismissRaidReward}>
              Back to Levels
            </button>
          ) : (
            <div className="raid-complete__actions">
              <button type="button" className="btn btn--primary btn--block raid-cta" onClick={goUpgradeDefense}>
                Upgrade Defense on Castle
              </button>
              <button type="button" className="btn btn--block raid-cta--ghost" onClick={dismissRaidReward}>
                Back to Levels
              </button>
            </div>
          )
        ) : (
          <button
            type="button"
            className="btn btn--primary btn--block raid-cta"
            disabled={state.raidBusy || autoSaving}
            onClick={() => completeRaid(stage.code, { startedAtMs, unlockedNext: willUnlock })}
          >
            {state.raidBusy || autoSaving ? (victory ? 'Saving Victory...' : 'Recording Result...') : 'Retry Save Result'}
          </button>
        )}
      </div>
    </div>
  );
}
