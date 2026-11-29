package com.css.fort.Entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

/**
 * One building a player has placed in a castle slot.
 * An empty slot simply has no row. Name, description, icon and costs come from the definition.
 */
@Entity
@Table(
        name = "building",
        uniqueConstraints = @UniqueConstraint(name = "uk_building_castle_slot", columnNames = {"castle_id", "castle_slot"})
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

    // EAGER so the card/slot can show name, icon and description without extra queries
    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "definition_id", nullable = false)
    private BuildingDefinition definition;

    @Enumerated(EnumType.STRING)
    @Column(name = "castle_slot", nullable = false, length = 20)
    private CastleSlot slot;

    @Column(nullable = false)
    private int buildingLvl;

    @Column(nullable = false)
    private int buildingHp;

    @Column(nullable = false)
    private int maxBuildingHp;

    protected Building() {}

    /**
     * Create buildings through castle.placeBuilding(definition, slot), which also assigns the castle.
     * The slot must belong to the same category as the building.
     */
    public Building(BuildingDefinition definition, CastleSlot slot) {
        requireSlotAccepts(slot, definition.getBuildingType());
        this.definition = definition;
        this.slot = slot;
        this.buildingLvl = 1;
        this.maxBuildingHp = definition.getBaseHp();
        this.buildingHp = definition.getBaseHp();
    }

    // ----- Getters -----

    public Long getBuildingId() { return buildingId; }

    public CastleBase getCastle() { return castle; }
    void setCastle(CastleBase castle) { this.castle = castle; }

    public BuildingDefinition getDefinition() { return definition; }
    public CastleSlot getSlot() { return slot; }
    public int getBuildingLvl() { return buildingLvl; }
    public int getBuildingHp() { return buildingHp; }
    public int getMaxBuildingHp() { return maxBuildingHp; }

    // ----- Behavior -----

    /** Use CastleBase.moveBuilding, which also checks that the target slot is empty. */
    void moveTo(CastleSlot newSlot) {
        if (definition.getBuildingType() == BuildingType.MAIN) {
            throw new IllegalStateException("The main building cannot be moved");
        }
        requireSlotAccepts(newSlot, definition.getBuildingType());
        this.slot = newSlot;
    }

    /**
     * Exchanges everything except the slot with another building. Used by CastleBase.swapBuildings
     * so that both rows keep their slot and the unique (castle, slot) rule is never broken.
     */
    void swapContentWith(Building other) {
        BuildingDefinition tmpDefinition = this.definition;
        int tmpLvl = this.buildingLvl;
        int tmpHp = this.buildingHp;
        int tmpMaxHp = this.maxBuildingHp;

        this.definition = other.definition;
        this.buildingLvl = other.buildingLvl;
        this.buildingHp = other.buildingHp;
        this.maxBuildingHp = other.maxBuildingHp;

        other.definition = tmpDefinition;
        other.buildingLvl = tmpLvl;
        other.buildingHp = tmpHp;
        other.maxBuildingHp = tmpMaxHp;
    }

    // Serialized as "main" so the frontend can disable move/remove for the Keep
    public boolean isMain() {
        return definition.getBuildingType() == BuildingType.MAIN;
    }

    public boolean canLevelUp() {
        return buildingLvl < MAX_BUILDING_LEVEL;
    }

    public void lvlUp() {
        if (!canLevelUp()) {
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

    // Serialized as "destroyed"
    public boolean isDestroyed() {
        return buildingHp <= 0;
    }

    private static void requireSlotAccepts(CastleSlot slot, BuildingType type) {
        if (slot == null || !slot.accepts(type)) {
            throw new IllegalArgumentException("A " + type + " building cannot be placed in slot " + slot);
        }
    }
}
