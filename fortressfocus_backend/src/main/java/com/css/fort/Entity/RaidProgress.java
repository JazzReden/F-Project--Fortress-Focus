package com.css.fort.Entity;

import jakarta.persistence.*;

import java.time.Duration;
import java.time.Instant;

/**
 * One player's progress on one raid stage. Created the first time the player starts that raid
 * (there is no row before that: an un-started stage simply has no RaidProgress).
 * Across all of a player's stages, at most one row may have inProgress = true at once; RaidService
 * enforces that, not the database.
 */
@Entity
@Table(
        name = "raid_progress",
        uniqueConstraints = @UniqueConstraint(name = "uk_raid_progress_user_raid", columnNames = {"user_id", "raid_definition_id"})
)
public class RaidProgress {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long raidProgressId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "raid_definition_id", nullable = false)
    private RaidDefinition raidDefinition;

    @Column(nullable = false)
    private boolean cleared;

    @Column(nullable = false)
    private int timesCleared;

    @Column(nullable = false)
    private boolean inProgress;

    // When the current attempt was started; null whenever inProgress is false.
    @Column(name = "started_at")
    private Instant startedAt;

    // When the stage was last cleared, and how long that run took. Null until the first clear.
    @Column(name = "last_completed_at")
    private Instant lastCompletedAt;

    @Column(name = "last_duration_seconds")
    private Integer lastDurationSeconds;

    // When the player was last defeated on this stage, so auto-settled losses remain idempotent for finish().
    @Column(name = "last_defeated_at")
    private Instant lastDefeatedAt;

    // Effective duration locked in when the current attempt started (accounts for castle defense structures).
    @Column(name = "effective_duration_seconds")
    private Integer effectiveDurationSeconds;

    protected RaidProgress() {}

    public RaidProgress(User user, RaidDefinition raidDefinition) {
        if (user == null || raidDefinition == null) {
            throw new IllegalArgumentException("User and raid are required");
        }
        this.user = user;
        this.raidDefinition = raidDefinition;
        this.cleared = false;
        this.timesCleared = 0;
        this.inProgress = false;
    }

    // ----- Getters -----

    public Long getRaidProgressId() { return raidProgressId; }
    public User getUser() { return user; }
    public RaidDefinition getRaidDefinition() { return raidDefinition; }
    public boolean isCleared() { return cleared; }
    public int getTimesCleared() { return timesCleared; }
    public boolean isInProgress() { return inProgress; }
    public Instant getStartedAt() { return startedAt; }
    public Instant getLastCompletedAt() { return lastCompletedAt; }
    public Instant getLastDefeatedAt() { return lastDefeatedAt; }
    public Integer getLastDurationSeconds() { return lastDurationSeconds; }
    public Integer getEffectiveDurationSeconds() { return effectiveDurationSeconds; }

    /** Duration (seconds) required for the current or fallback run. */
    public int requiredDurationSeconds(RaidDefinition def) {
        return effectiveDurationSeconds != null && effectiveDurationSeconds > 0
                ? effectiveDurationSeconds
                : def.getDurationSeconds();
    }

    // ----- Lifecycle -----

    /** Marks a fresh attempt as begun now with the defense-adjusted duration locked in. */
    public void begin(int durationSeconds) {
        this.inProgress = true;
        this.startedAt = Instant.now();
        this.effectiveDurationSeconds = Math.max(1, durationSeconds);
    }

    /** Ends the current attempt with no reward (abandoned, or retreated from). */
    public void stop() {
        this.inProgress = false;
        this.startedAt = null;
        this.effectiveDurationSeconds = null;
    }

    /** Marks the stage cleared: records how long the run took and ends the attempt. */
    public void clear(long durationSeconds) {
        this.cleared = true;
        this.timesCleared += 1;
        this.lastCompletedAt = Instant.now();
        this.lastDurationSeconds = (int) durationSeconds;
        stop();
    }

    /** Ends an unsuccessful raid attempt without clearing the stage or granting rewards. */
    public void defeat() {
        this.lastDefeatedAt = Instant.now();
        stop();
    }

    /** Seconds elapsed since the current attempt began, or -1 when nothing is in progress. */
    public long secondsElapsed() {
        return inProgress && startedAt != null ? Duration.between(startedAt, Instant.now()).getSeconds() : -1;
    }
}
