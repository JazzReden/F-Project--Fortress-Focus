package com.css.fort.Service;

import com.css.fort.Dto.RaidResponse;
import com.css.fort.Dto.RaidResponse.DefenderResponse;
import com.css.fort.Dto.RaidResponse.DefenseSummaryResponse;
import com.css.fort.Dto.RaidResponse.GearResponse;
import com.css.fort.Dto.RaidResponse.RewardResponse;
import com.css.fort.Dto.RaidResponse.StageResponse;
import com.css.fort.Dto.UserResponse.MaterialsResponse;
import com.css.fort.Entity.Building;
import com.css.fort.Entity.BuildingCategory;
import com.css.fort.Entity.CastleBase;
import com.css.fort.Entity.Materials;
import com.css.fort.Entity.RaidDefinition;
import com.css.fort.Entity.RaidProgress;
import com.css.fort.Entity.User;
import com.css.fort.Exception.ApiException;
import com.css.fort.Repository.CastleRepository;
import com.css.fort.Repository.RaidDefinitionRepository;
import com.css.fort.Repository.RaidProgressRepository;
import com.css.fort.Repository.UserGearRepository;
import com.css.fort.Repository.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * The signed-in player's raids: the stage list with unlock and clear state, starting a raid
 * (spends Knowledge), finishing one (pays Coins only) and retreating from one.
 * Castle defense structures (Archer Tower, Wizard Tower, Crossbow Tower, Ballista, Tesla Tower)
 * defend the castle and speed up raids; when none are built, only a weak Wizard defends.
 */
@Service
public class RaidService {

    public static final int FALLBACK_WIZARD_DPS = 5;

    private final RaidDefinitionRepository definitions;
    private final RaidProgressRepository progresses;
    private final UserGearRepository gearRepository;
    private final UserRepository users;
    private final CastleRepository castles;

    public RaidService(RaidDefinitionRepository definitions, RaidProgressRepository progresses,
                       UserGearRepository gearRepository, UserRepository users, CastleRepository castles) {
        this.definitions = definitions;
        this.progresses = progresses;
        this.gearRepository = gearRepository;
        this.users = users;
        this.castles = castles;
    }

    /**
     * Every stage in order, with the player's progress, their active castle defense, and balances.
     * Any in-progress raid whose duration has already elapsed is automatically settled and paid out.
     */
    @Transactional
    public RaidResponse list(Long userId) {
        try {
            User user = requireUser(userId);
            RewardResponse settled = settleExpiredRaid(userId, user);
            return view(userId, settled);
        } catch (ObjectOptimisticLockingFailureException | DataIntegrityViolationException e) {
            throw new ApiException(HttpStatus.CONFLICT, "Your account changed. Please try again.");
        }
    }

    /**
     * Starts a raid: it must be unlocked, no other raid may already be running, and the player
     * must be able to pay the entry cost. Spends the cost and marks the raid in progress.
     * 404 for an unknown code; 409 when locked, already running, or unaffordable.
     */
    @Transactional
    public RaidResponse start(Long userId, String code) {
        try {
            User user = requireUser(userId);
            settleExpiredRaid(userId, user);
            RaidDefinition raid = requireRaid(code);
            List<RaidDefinition> all = definitions.findAllByOrderBySequenceAsc();
            Map<String, RaidProgress> byCode = progressByCode(userId);

            progresses.findByUserUserIdAndInProgressTrue(userId).ifPresent(running -> {
                throw new ApiException(HttpStatus.CONFLICT,
                        "Finish or retreat from " + running.getRaidDefinition().getName() + " first.");
            });

            String lockedReason = lockedReasonFor(raid, all, byCode);
            if (lockedReason != null) {
                throw new ApiException(HttpStatus.CONFLICT, lockedReason);
            }

            DefenseSummaryResponse defense = defenseSummary(userId);

            Materials materials = user.getMaterials();
            if (materials.getKnowledge() < raid.getEntryKnowledge()) {
                throw new ApiException(HttpStatus.CONFLICT, "Not enough Knowledge to start " + raid.getName() + ".");
            }
            if (raid.getEntryKnowledge() > 0) {
                materials.spendKnowledge(raid.getEntryKnowledge());
            }

            RaidProgress progress = byCode.get(raid.getCode());
            if (progress == null) {
                progress = progresses.save(new RaidProgress(user, raid));
            }
            progress.begin(effectiveDurationSeconds(raid, defense));
            progresses.flush(); // surface a conflict here, not after returning

            return view(userId, null);
        } catch (ObjectOptimisticLockingFailureException | DataIntegrityViolationException e) {
            throw new ApiException(HttpStatus.CONFLICT, "Your account changed. Please try again.");
        }
    }

    /**
     * Finishes the raid in progress: it must be this exact raid, and it must have run for at
     * least its duration. If defense DPS meets the stage requirement, pays Coins and marks cleared;
     * otherwise the defense is overwhelmed (defeat, 0 Coins, stage not cleared). Idempotent if the
     * raid was just auto-settled seconds earlier.
     */
    @Transactional
    public RaidResponse finish(Long userId, String code) {
        try {
            User user = requireUser(userId);
            RaidDefinition raid = requireRaid(code);
            Optional<RaidProgress> maybeProgress = progresses.findByUserUserIdAndRaidDefinitionCode(userId, raid.getCode());
            RaidProgress progress = maybeProgress.orElseThrow(
                    () -> new ApiException(HttpStatus.CONFLICT, raid.getName() + " is not in progress."));

            if (!progress.isInProgress()) {
                Instant now = Instant.now();
                DefenseSummaryResponse defense = defenseSummary(userId);
                if (progress.isCleared() && progress.getLastCompletedAt() != null
                        && Duration.between(progress.getLastCompletedAt(), now).getSeconds() <= 15) {
                    return view(userId, new RewardResponse(
                            raid.getCode(), raid.getName(), raid.getRewardCoins(), true,
                            defense.totalDps(), raid.getRequiredDps()));
                }
                if (progress.getLastDefeatedAt() != null
                        && Duration.between(progress.getLastDefeatedAt(), now).getSeconds() <= 15) {
                    return view(userId, new RewardResponse(
                            raid.getCode(), raid.getName(), 0, false,
                            defense.totalDps(), raid.getRequiredDps()));
                }
                throw new ApiException(HttpStatus.CONFLICT, raid.getName() + " is not in progress.");
            }

            long elapsed = progress.secondsElapsed();
            int requiredDuration = progress.requiredDurationSeconds(raid);
            if (elapsed < requiredDuration) {
                throw new ApiException(HttpStatus.CONFLICT, "The raid is still running.");
            }

            RewardResponse reward = resolveOutcome(userId, user, progress, elapsed);
            return view(userId, reward);
        } catch (ObjectOptimisticLockingFailureException | DataIntegrityViolationException e) {
            throw new ApiException(HttpStatus.CONFLICT, "Your account changed. Please try again.");
        }
    }

    /** Leaves the raid in progress with no reward. The entry cost already paid is not refunded. */
    @Transactional
    public RaidResponse abandon(Long userId, String code) {
        RaidDefinition raid = requireRaid(code);
        RaidProgress progress = progresses.findByUserUserIdAndRaidDefinitionCode(userId, raid.getCode())
                .filter(RaidProgress::isInProgress)
                .orElseThrow(() -> new ApiException(HttpStatus.CONFLICT, raid.getName() + " is not in progress."));
        progress.stop();
        return view(userId, null);
    }

    // ----- Internal helpers -----

    /** If the player's running raid has finished its timer, resolve victory or defeat immediately. */
    private RewardResponse settleExpiredRaid(Long userId, User user) {
        Optional<RaidProgress> running = progresses.findByUserUserIdAndInProgressTrue(userId);
        if (running.isEmpty()) return null;
        RaidProgress progress = running.get();
        RaidDefinition raid = progress.getRaidDefinition();
        long elapsed = progress.secondsElapsed();
        int required = progress.requiredDurationSeconds(raid);
        if (elapsed < required) return null;
        return resolveOutcome(userId, user, progress, elapsed);
    }

    private RewardResponse resolveOutcome(Long userId, User user, RaidProgress progress, long elapsed) {
        RaidDefinition raid = progress.getRaidDefinition();
        DefenseSummaryResponse defense = defenseSummary(userId);
        if (defense.totalDps() < raid.getRequiredDps()) {
            progress.defeat();
            progresses.flush();
            return new RewardResponse(
                    raid.getCode(), raid.getName(), 0, false, defense.totalDps(), raid.getRequiredDps());
        }
        Materials materials = user.getMaterials();
        if (raid.getRewardCoins() > 0) {
            materials.addCoins(raid.getRewardCoins());
        }
        progress.clear(elapsed);
        progresses.flush();
        return new RewardResponse(
                raid.getCode(), raid.getName(), raid.getRewardCoins(), true, defense.totalDps(), raid.getRequiredDps());
    }

    private RaidResponse view(Long userId, RewardResponse lastReward) {
        User user = requireUser(userId);
        List<RaidDefinition> all = definitions.findAllByOrderBySequenceAsc();
        Map<String, RaidProgress> byCode = progressByCode(userId);
        DefenseSummaryResponse defense = defenseSummary(userId);

        List<StageResponse> stages = all.stream()
                .map(def -> {
                    RaidProgress progress = byCode.get(def.getCode());
                    String lockedReason = lockedReasonFor(def, all, byCode);
                    int previewDuration = effectiveDurationSeconds(def, defense);
                    return StageResponse.from(def, progress, previewDuration, lockedReason != null, lockedReason);
                })
                .toList();

        List<GearResponse> gear = gearRepository.findByUserUserIdOrderByEarnedAtDesc(userId).stream()
                .map(GearResponse::from)
                .toList();

        return new RaidResponse(stages, gear, MaterialsResponse.from(user.getMaterials()), user.getXp(), defense, lastReward);
    }

    /**
     * Reads the player's equipped castle defense structures. When none are placed on the castle,
     * only the weak lone Wizard (5 dps) remains to defend.
     */
    private DefenseSummaryResponse defenseSummary(Long userId) {
        List<DefenderResponse> structures = castles.findByUserUserId(userId)
                .map(CastleBase::getBuildings)
                .orElse(List.of())
                .stream()
                .filter(b -> b.getDefinition().getCategory() == BuildingCategory.DEFENSE)
                .sorted(Comparator.comparing(b -> b.getSlot().getId()))
                .map(b -> new DefenderResponse(
                        b.getSlot().getId(),
                        b.getDefinition().getCode(),
                        b.getDefinition().getName(),
                        b.getBuildingLvl(),
                        b.getDamage(),
                        b.getBuildingHp(),
                        b.getMaxBuildingHp()))
                .toList();

        boolean fallbackWizard = structures.isEmpty();
        int totalDps = fallbackWizard
                ? FALLBACK_WIZARD_DPS
                : structures.stream().mapToInt(DefenderResponse::dps).sum();
        return new DefenseSummaryResponse(structures, totalDps, fallbackWizard, FALLBACK_WIZARD_DPS);
    }

    /**
     * Scales raid duration relative to the stage's required DPS: barely meeting requiredDps takes
     * the full base duration, while upgrading defense structures further speeds clears down to 40%
     * (minimum 15s).
     */
    public static int effectiveDurationSeconds(int baseDurationSeconds, int requiredDps, int totalDps) {
        if (totalDps <= requiredDps) {
            return baseDurationSeconds;
        }
        double ratio = Math.max(0.4, (requiredDps + 15.0) / (totalDps + 15.0));
        return Math.max(15, (int) Math.round(baseDurationSeconds * ratio));
    }

    private int effectiveDurationSeconds(RaidDefinition raid, DefenseSummaryResponse defense) {
        return effectiveDurationSeconds(raid.getDurationSeconds(), raid.getRequiredDps(), defense.totalDps());
    }

    /** Null when the stage can be started; otherwise why not. Only the immediately previous stage matters. */
    private String lockedReasonFor(RaidDefinition raid, List<RaidDefinition> all, Map<String, RaidProgress> byCode) {
        if (raid.getSequence() <= 1) return null;
        RaidDefinition previous = all.stream()
                .filter(d -> d.getSequence() == raid.getSequence() - 1)
                .findFirst().orElse(null);
        if (previous == null) return null;
        RaidProgress previousProgress = byCode.get(previous.getCode());
        boolean previousCleared = previousProgress != null && previousProgress.isCleared();
        return previousCleared ? null : "Clear " + previous.getName() + " first.";
    }

    private Map<String, RaidProgress> progressByCode(Long userId) {
        return progresses.findByUserUserId(userId).stream()
                .collect(Collectors.toMap(p -> p.getRaidDefinition().getCode(), p -> p));
    }

    private RaidDefinition requireRaid(String code) {
        return definitions.findByCode(code == null ? "" : code.trim().toLowerCase())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Unknown raid."));
    }

    private User requireUser(Long userId) {
        return users.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "You need to sign in."));
    }
}
