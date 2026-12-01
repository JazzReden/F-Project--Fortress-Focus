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

    public static final int MAX_BUILDING_LEVEL = 20;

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

    // Serialized as "maxLevel": the UI can disable the Upgrade button
    public boolean isMaxLevel() {
        return buildingLvl >= MAX_BUILDING_LEVEL;
    }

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
     * Raises the level and HP. Charging the player (Materials.spendBuildCost with getUpgradeCost())
     * belongs in the service, in the same transaction.
     */
    public void lvlUp() {
        if (isMaxLevel()) {
            throw new IllegalStateException("Building is already at max level");
        }
        this.buildingLvl++;
        int hpGain = 10 * this.buildingLvl + 90;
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
