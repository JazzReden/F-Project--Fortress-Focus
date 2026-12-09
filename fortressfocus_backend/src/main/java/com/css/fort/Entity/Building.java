package com.css.fort.Entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

import java.time.Duration;
import java.time.Instant;

/**
 * One building placed in a castle slot, with its own level and HP.
 * What kind of building it is (name, category, cost, ...) comes from its BuildingDefinition.
 * An empty slot simply has no Building row.
 */
@Entity
@Table(
        name = "building",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_building_castle_slot",
                columnNames = {"castle_id", "castle_slot"}
        )
)
public class Building {

    // Highest level a defense building can reach. Resource buildings stop at 3, core and special at 1.
    public static final int MAX_BUILDING_LEVEL = 20;
    public static final int MAX_RESOURCE_LEVEL = 10;

    // Resource buildings: level 1 output and storage; every level above adds +50% of these.
    public static final int BASE_PRODUCTION_PER_MINUTE = 10;
    public static final int BASE_STORAGE = 250;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long buildingId;

    // Hidden from JSON to prevent a CastleBase -> Building -> CastleBase loop
    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "castle_id", nullable = false)
    private CastleBase castle;

    // EAGER: the frontend always needs the name, category and cost to draw a tile
    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "definition_id", nullable = false)
    private BuildingDefinition definition;

    // Which of the 12 fixed slots this building sits in (unique per castle)
    @Enumerated(EnumType.STRING)
    @Column(name = "castle_slot", nullable = false, length = 20)
    private CastleSlot slot;

    @Column(nullable = false)
    private int buildingLvl;

    @Column(nullable = false)
    private int buildingHp;

    @Column(nullable = false)
    private int maxBuildingHp;

    // When production was last paid out. Only whole minutes are paid; the remainder carries over.
    // Null on rows created before production existed (treated as "now" the first time).
    @Column(name = "last_produced_at")
    private Instant lastProducedAt;

    protected Building() {}

    /**
     * Only CastleBase creates buildings (placeBuilding), which also assigns the castle.
     * The slot must belong to the same category as the building.
     */
    Building(BuildingDefinition definition, CastleSlot slot) {
        if (definition == null || slot == null) {
            throw new IllegalArgumentException("Building and slot are required");
        }
        if (definition.getCategory() != slot.getCategory()) {
            throw new IllegalArgumentException("A " + definition.getCategory().getId()
                    + " building cannot be placed in a " + slot.getCategory().getId() + " slot");
        }
        this.definition = definition;
        this.slot = slot;
        this.buildingLvl = 1;
        this.maxBuildingHp = definition.getBaseHp();
        this.buildingHp = definition.getBaseHp();
        this.lastProducedAt = Instant.now(); // production starts when the building is built
    }

    /** Places a stored (unequipped) building back on the grid, keeping its level and HP. Production restarts now. */
    Building(StoredBuilding stored, CastleSlot slot) {
        this(stored.getDefinition(), slot);
        this.buildingLvl = stored.getBuildingLvl();
        this.buildingHp = stored.getBuildingHp();
        this.maxBuildingHp = stored.getMaxBuildingHp();
    }

    // ----- Production -----

    /**
     * Returns how many whole minutes have passed since production was last paid out and moves the
     * clock forward by exactly those minutes (the leftover seconds count towards the next minute).
     * The caller pays the player: minutes x the building's per-minute output.
     */
    public long collectProductionMinutes(Instant now) {
        if (lastProducedAt == null) {
            lastProducedAt = now;
            return 0;
        }
        long minutes = Duration.between(lastProducedAt, now).toMinutes();
        if (minutes <= 0) {
            return 0; // also covers a clock that moved backwards
        }
        lastProducedAt = lastProducedAt.plus(Duration.ofMinutes(minutes));
        return minutes;
    }

    public Instant getLastProducedAt() { return lastProducedAt; }

    // ----- Getters -----

    public Long getBuildingId() { return buildingId; }

    public CastleBase getCastle() { return castle; }
    void setCastle(CastleBase castle) { this.castle = castle; }

    public BuildingDefinition getDefinition() { return definition; }
    public CastleSlot getSlot() { return slot; }
    public int getBuildingLvl() { return buildingLvl; }
    public int getBuildingHp() { return buildingHp; }
    public int getMaxBuildingHp() { return maxBuildingHp; }

    // ----- Rules the frontend needs -----

    // Serialized as "core": the UI should disable move and remove for these
    public boolean isCore() {
        return definition.getCategory() == BuildingCategory.CORE;
    }

    /** Highest level for a category: defense 20, resource 3, core and special stay at 1. */
    public static int maxLevelFor(BuildingCategory category) {
        return switch (category) {
            case DEFENSE -> MAX_BUILDING_LEVEL;
            case RESOURCE -> MAX_RESOURCE_LEVEL;
            default -> 1;
        };
    }

    public int getMaxLevel() {
        return maxLevelFor(definition.getCategory());
    }

    // Serialized as "maxLevel": the UI can disable the Upgrade button
    public boolean isMaxLevel() {
        return buildingLvl >= getMaxLevel();
    }

    /** Resource output per minute at a level: 10, 15, 20 (+50% of the base per level). 0 for other buildings. */
    public static int productionAt(BuildingCategory category, int level) {
        return category == BuildingCategory.RESOURCE ? BASE_PRODUCTION_PER_MINUTE + 5 * (level - 1) : 0;
    }

    /** Storage this building adds at a level: 250, 375, 500 (+50% of the base per level). 0 for other buildings. */
    public static int storageAt(BuildingCategory category, int level) {
        return category == BuildingCategory.RESOURCE ? BASE_STORAGE + 125 * (level - 1) : 0;
    }

    /** HP gained when reaching a level. Always a multiple of 10, so HP stays divisible by 10. */
    public static int hpGainAt(int level) {
        return 10 * level + 90;
    }

    public int getProductionPerMinute() { return productionAt(definition.getCategory(), buildingLvl); }
    public int getStorageCapacity() { return storageAt(definition.getCategory(), buildingLvl); }

    /** Damage per second at the current level (defense only, else 0). */
    public int getDamage() { return definition.getDamageAtLevel(buildingLvl); }

    /** "14 dps" for defense buildings, null for all others. */
    public String getStatLabel() { return definition.getStatAtLevel(buildingLvl); }

    // Serialized as "destroyed"
    public boolean isDestroyed() {
        return buildingHp <= 0;
    }

    /** What the Upgrade button costs right now. Serialized as "upgradeCost". */
    public BuildCost getUpgradeCost() {
        return definition.getUpgradeCostFrom(buildingLvl);
    }

    // ----- Behavior -----

    /**
     * Raises the level and HP (damage, output and storage follow from the level). Charging the player (Materials.spendBuildCost with getUpgradeCost())
     * belongs in the service, in the same transaction.
     */
    public void lvlUp() {
        if (isMaxLevel()) {
            throw new IllegalStateException("Building is already at max level");
        }
        this.buildingLvl++;
        int hpGain = hpGainAt(this.buildingLvl);
        this.maxBuildingHp += hpGain;
        this.buildingHp += hpGain;
    }

    public void takeDamage(int damage) {
        if (damage < 0) throw new IllegalArgumentException("Damage cannot be negative");
        this.buildingHp = Math.max(0, buildingHp - damage);
    }

    public void repair(int amount) {
        if (amount < 0) throw new IllegalArgumentException("Repair amount cannot be negative");
        this.buildingHp = Math.min(maxBuildingHp, buildingHp + amount);
    }

    // ----- Used only by CastleBase -----

    /** Moves to another slot. CastleBase checks that the target is empty and the same category. */
    void moveTo(CastleSlot newSlot) {
        this.slot = newSlot;
    }

    /**
     * Exchanges everything except the slot with another building, so both rows keep their slot
     * and the unique (castle, slot) rule is never broken, even in the middle of an update.
     */
    void swapContentWith(Building other) {
        BuildingDefinition tmpDefinition = this.definition;
        int tmpLvl = this.buildingLvl;
        int tmpHp = this.buildingHp;
        int tmpMaxHp = this.maxBuildingHp;
        Instant tmpProducedAt = this.lastProducedAt;

        this.definition = other.definition;
        this.buildingLvl = other.buildingLvl;
        this.buildingHp = other.buildingHp;
        this.maxBuildingHp = other.maxBuildingHp;

        other.definition = tmpDefinition;
        other.buildingLvl = tmpLvl;
        other.buildingHp = tmpHp;
        other.maxBuildingHp = tmpMaxHp;
        this.lastProducedAt = other.lastProducedAt; // the production clock travels with the building
        other.lastProducedAt = tmpProducedAt;
    }

    /**
     * Exchanges this placed building with a stored one: the stored content takes the slot (and
     * starts producing now) and this building's content goes to storage. Both rows are updated in
     * place, so nothing is inserted or deleted.
     */
    void swapContentWithStored(StoredBuilding stored) {
        BuildingDefinition tmpDefinition = this.definition;
        int tmpLvl = this.buildingLvl;
        int tmpHp = this.buildingHp;
        int tmpMaxHp = this.maxBuildingHp;

        this.definition = stored.getDefinition();
        this.buildingLvl = stored.getBuildingLvl();
        this.buildingHp = stored.getBuildingHp();
        this.maxBuildingHp = stored.getMaxBuildingHp();
        this.lastProducedAt = Instant.now();

        stored.setContent(tmpDefinition, tmpLvl, tmpHp, tmpMaxHp);
    }
}
