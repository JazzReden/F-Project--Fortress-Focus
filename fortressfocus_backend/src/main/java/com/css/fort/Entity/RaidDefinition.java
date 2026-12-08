package com.css.fort.Entity;

import jakarta.persistence.*;

/**
 * Catalog entry for one raid stage, shared by all players: Goblin Skirmish, Bandit Ambush, ...
 * Stages unlock in order: sequence 1 is always unlocked, sequence N+1 unlocks once the player has
 * cleared sequence N (see RaidService). A player's own progress on a stage is RaidProgress.
 */
@Entity
@Table(
        name = "raid_definition",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_raid_definition_code", columnNames = "code"),
                @UniqueConstraint(name = "uk_raid_definition_sequence", columnNames = "sequence")
        }
)
public class RaidDefinition {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long raidDefinitionId;

    // Stable slug, e.g. "bandit-ambush".
    @Column(nullable = false, length = 50)
    private String code;

    @Column(name = "raid_name", nullable = false, length = 100)
    private String name;

    // Order the stages unlock in, 1-based. Stage 1 is always unlocked.
    @Column(nullable = false)
    private int sequence;

    // Short description shown on the Levels page.
    @Column(length = 500)
    private String summary;

    // Knowledge spent to start the raid.
    @Column(nullable = false)
    private int entryKnowledge;

    // Knowledge, XP and gear kept at 0/null for legacy column compatibility; raids now reward coins only.
    @Column(nullable = false)
    private int rewardKnowledge;

    @Column(nullable = false)
    private int rewardXp;

    @Column(nullable = false)
    private int rewardCoins = 0;

    // Name of the gear piece this raid can drop, or null for no gear.
    @Column(length = 100)
    private String gearReward;

    // How long the raid runs (seconds) before it can be finished (base duration when barely meeting requiredDps).
    @Column(nullable = false)
    private int durationSeconds;

    // Minimum total defense DPS required to attempt this raid (prevents weak 5 dps Wizard from clearing later stages).
    @Column(nullable = false)
    private int requiredDps = 5;

    protected RaidDefinition() {}

    public RaidDefinition(String code, String name, int sequence, String summary,
                          int entryKnowledge, int rewardCoins, int durationSeconds) {
        this(code, name, sequence, summary, entryKnowledge, rewardCoins, durationSeconds, 5);
    }

    public RaidDefinition(String code, String name, int sequence, String summary,
                          int entryKnowledge, int rewardCoins, int durationSeconds, int requiredDps) {
        this(code, name, sequence, summary, entryKnowledge, 0, 0, rewardCoins, null, durationSeconds, requiredDps);
    }

    public RaidDefinition(String code, String name, int sequence, String summary,
                          int entryKnowledge, int rewardKnowledge, int rewardXp,
                          String gearReward, int durationSeconds) {
        this(code, name, sequence, summary, entryKnowledge, rewardKnowledge, rewardXp, 0, gearReward, durationSeconds, 5);
    }

    public RaidDefinition(String code, String name, int sequence, String summary,
                          int entryKnowledge, int rewardKnowledge, int rewardXp, int rewardCoins,
                          String gearReward, int durationSeconds, int requiredDps) {
        if (code == null || code.isBlank() || name == null || name.isBlank()) {
            throw new IllegalArgumentException("Code and name are required");
        }
        if (sequence < 1) {
            throw new IllegalArgumentException("Sequence must be at least 1");
        }
        if (entryKnowledge < 0 || rewardKnowledge < 0 || rewardXp < 0 || rewardCoins < 0 || requiredDps < 0) {
            throw new IllegalArgumentException("Costs, rewards and required DPS cannot be negative");
        }
        if (durationSeconds <= 0) {
            throw new IllegalArgumentException("Duration must be positive");
        }
        this.code = code.trim().toLowerCase();
        this.name = name.trim();
        this.sequence = sequence;
        this.summary = summary;
        this.entryKnowledge = entryKnowledge;
        this.rewardKnowledge = rewardKnowledge;
        this.rewardXp = rewardXp;
        this.rewardCoins = rewardCoins;
        this.gearReward = gearReward;
        this.durationSeconds = durationSeconds;
        this.requiredDps = requiredDps;
    }

    // ----- Getters / setters (seeder refreshes everything except code and identity) -----

    public Long getRaidDefinitionId() { return raidDefinitionId; }
    public String getCode() { return code; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public int getSequence() { return sequence; }
    public void setSequence(int sequence) { this.sequence = sequence; }

    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }

    public int getEntryKnowledge() { return entryKnowledge; }
    public void setEntryKnowledge(int entryKnowledge) { this.entryKnowledge = entryKnowledge; }

    public int getRewardKnowledge() { return rewardKnowledge; }
    public void setRewardKnowledge(int rewardKnowledge) { this.rewardKnowledge = rewardKnowledge; }

    public int getRewardXp() { return rewardXp; }
    public void setRewardXp(int rewardXp) { this.rewardXp = rewardXp; }

    public int getRewardCoins() { return rewardCoins; }
    public void setRewardCoins(int rewardCoins) { this.rewardCoins = rewardCoins; }

    public String getGearReward() { return gearReward; }
    public void setGearReward(String gearReward) { this.gearReward = gearReward; }

    public int getDurationSeconds() { return durationSeconds; }
    public void setDurationSeconds(int durationSeconds) { this.durationSeconds = durationSeconds; }

    public int getRequiredDps() { return requiredDps; }
    public void setRequiredDps(int requiredDps) { this.requiredDps = requiredDps; }

    // Catalog entries are identified by their unique code
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof RaidDefinition other)) return false;
        return code != null && code.equals(other.getCode());
    }

    @Override
    public int hashCode() {
        return code == null ? 0 : code.hashCode();
    }
}
