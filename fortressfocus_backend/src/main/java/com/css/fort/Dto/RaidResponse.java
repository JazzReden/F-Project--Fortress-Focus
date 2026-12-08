package com.css.fort.Dto;

import com.css.fort.Dto.UserResponse.MaterialsResponse;
import com.css.fort.Entity.RaidDefinition;
import com.css.fort.Entity.RaidProgress;
import com.css.fort.Entity.UserGear;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Everything the Levels page needs: every stage in order with the player's progress, their active
 * castle defense structures (or weak Wizard fallback), balances and any just-claimed coin reward.
 */
public record RaidResponse(List<StageResponse> stages, List<GearResponse> gear,
                           MaterialsResponse materials, long xp, DefenseSummaryResponse defense,
                           RewardResponse lastReward) {

    /**
     * One raid stage with the player's progress on it. locked is true until the previous stage
     * (by sequence) is cleared; stage 1 is never locked. durationSeconds is the defense-adjusted
     * duration for this attempt/castle; baseDurationSeconds is the unboosted duration.
     */
    public record StageResponse(String code, String name, String summary, int sequence,
                                int entryKnowledge, int rewardCoins, int requiredDps,
                                int durationSeconds, int baseDurationSeconds,
                                boolean locked, String lockedReason,
                                boolean cleared, int timesCleared, Integer lastDurationSeconds,
                                boolean inProgress, Long secondsRemaining) {

        public static StageResponse from(RaidDefinition def, RaidProgress progress, int previewDurationSeconds,
                                         boolean locked, String lockedReason) {
            boolean cleared = progress != null && progress.isCleared();
            int timesCleared = progress == null ? 0 : progress.getTimesCleared();
            Integer lastDurationSeconds = progress == null ? null : progress.getLastDurationSeconds();
            boolean inProgress = progress != null && progress.isInProgress();
            int durationSeconds = inProgress
                    ? progress.requiredDurationSeconds(def)
                    : previewDurationSeconds;
            Long secondsRemaining = inProgress
                    ? Math.max(0, durationSeconds - progress.secondsElapsed())
                    : null;
            return new StageResponse(def.getCode(), def.getName(), def.getSummary(), def.getSequence(),
                    def.getEntryKnowledge(), def.getRewardCoins(), def.getRequiredDps(),
                    durationSeconds, def.getDurationSeconds(),
                    locked, lockedReason, cleared, timesCleared, lastDurationSeconds,
                    inProgress, secondsRemaining);
        }
    }

    /** One defense structure currently placed on the player's castle. */
    public record DefenderResponse(String slotId, String code, String name, int level, int dps, int hp, int maxHp) {}

    /**
     * What defends the castle during raids: the equipped defense structures, or the weak lone Wizard
     * when no defense structures are placed on the castle.
     */
    public record DefenseSummaryResponse(List<DefenderResponse> structures, int totalDps,
                                         boolean usingFallbackWizard, int fallbackWizardDps) {}

    /** Legacy gear record shape kept for compatibility (raids now reward coins only). */
    public record GearResponse(String name, String raidCode, LocalDateTime earnedAt) {
        public static GearResponse from(UserGear g) {
            return new GearResponse(g.getGearName(), g.getRaidCode(), g.getEarnedAt());
        }
    }

    /** Outcome and Coin payout when finishing a raid (victory = true awards Coins, false = defeated with 0 Coins). */
    public record RewardResponse(String raidCode, String raidName, int rewardCoins, boolean victory,
                                 int defenderDps, int requiredDps) {}
}
