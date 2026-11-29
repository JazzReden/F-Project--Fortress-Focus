package com.css.fort.Entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * One castle per user. There is a single fixed layout (see CastleSlot), so the layout is not stored.
 * The database only stores which building sits in which slot (Building rows). Empty slots have no row.
 */
@Entity
@Table(name = "castle_base")
public class CastleBase {

    public static final int MAX_CASTLE_LEVEL = 50;
    public static final int STARTING_DEFENDER_POWER = 100;
    public static final double STARTING_HEALTH = 1000;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long castleId;

    // Hidden from JSON to avoid exposing the user object (and to prevent serialization loops)
    @JsonIgnore
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    // Hidden from JSON: the frontend receives the full slot list through getSlots() instead
    @JsonIgnore
    @OneToMany(mappedBy = "castle", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("buildingId ASC")
    private List<Building> buildings = new ArrayList<>();

    @Column(nullable = false)
    private int visualTier;

    @Column(nullable = false)
    private int castleLvl;

    @Column(nullable = false)
    private int defenderPower;

    @Column(nullable = false)
    private double healthPoints;

    @Column(nullable = false)
    private double maxHealthPoints;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    protected CastleBase() {}

    /**
     * Creates the castle and places the main building (Keep) in its locked slot.
     * Call this once at signup, passing the catalog entry whose type is MAIN.
     */
    public CastleBase(User user, BuildingDefinition mainBuilding) {
        this.user = user;
        this.visualTier = 1;
        this.castleLvl = 1;
        this.defenderPower = STARTING_DEFENDER_POWER;
        this.maxHealthPoints = STARTING_HEALTH;
        this.healthPoints = STARTING_HEALTH;
        placeBuilding(mainBuilding, CastleSlot.MAIN_1);
    }

    // ----- Getters / setters -----

    public Long getCastleId() { return castleId; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    // Convenience for the frontend, since the user object itself is hidden
    public Long getUserId() { return user == null ? null : user.getUserId(); }

    public int getVisualTier() { return visualTier; }
    public void setVisualTier(int visualTier) {
        if (visualTier < 1) throw new IllegalArgumentException("Visual tier must be at least 1");
        this.visualTier = visualTier;
    }

    public int getCastleLvl() { return castleLvl; }
    public int getDefenderPower() { return defenderPower; }
    public double getHealthPoints() { return healthPoints; }
    public double getMaxHealthPoints() { return maxHealthPoints; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    // ----- Slot view for the frontend -----

    /** One entry of the castle grid. building is null when the slot is empty. */
    public record SlotView(CastleSlot slot, BuildingType category, Building building) {}

    /**
     * All 12 slots in template order, each with its category and occupant (or null).
     * React draws the grid from this list and highlights slots by category.
     * Needs an open transaction because it reads the lazy buildings list.
     */
    public List<SlotView> getSlots() {
        Map<CastleSlot, Building> bySlot = new EnumMap<>(CastleSlot.class);
        for (Building b : buildings) {
            bySlot.put(b.getSlot(), b);
        }
        List<SlotView> views = new ArrayList<>();
        for (CastleSlot slot : CastleSlot.values()) {
            views.add(new SlotView(slot, slot.getCategory(), bySlot.get(slot)));
        }
        return views;
    }

    // ----- Slots and buildings -----

    public Optional<Building> getBuildingAt(CastleSlot slot) {
        return buildings.stream().filter(b -> b.getSlot() == slot).findFirst();
    }

    public boolean isSlotEmpty(CastleSlot slot) {
        return getBuildingAt(slot).isEmpty();
    }

    /**
     * Places a new building into an empty slot of the matching category.
     * Cost and unlock checks belong in the service (see Materials.spendBuildCost and
     * BuildingDefinition.isUnlockedBy), done in the same transaction.
     */
    public Building placeBuilding(BuildingDefinition definition, CastleSlot slot) {
        if (definition == null || slot == null) {
            throw new IllegalArgumentException("Building and slot are required");
        }
        if (!isSlotEmpty(slot)) {
            throw new IllegalStateException("Slot " + slot + " is already occupied");
        }
        Building building = new Building(definition, slot); // checks the category matches the slot
        buildings.add(building);
        building.setCastle(this);
        return building;
    }

    /** Removes a building from its slot. The main building cannot be removed. */
    public void removeBuildingAt(CastleSlot slot) {
        Building building = requireBuildingAt(slot);
        if (building.getDefinition().getBuildingType() == BuildingType.MAIN) {
            throw new IllegalStateException("The main building cannot be removed");
        }
        buildings.remove(building);
        building.setCastle(null);
    }

    /** Moves a building to an empty slot of the same category. */
    public void moveBuilding(CastleSlot from, CastleSlot to) {
        if (from == to) return;
        Building building = requireBuildingAt(from);
        if (!isSlotEmpty(to)) {
            throw new IllegalStateException("Slot " + to + " is occupied, use swapBuildings instead");
        }
        building.moveTo(to);
    }

    /**
     * Swaps two buildings of the same category. The contents are exchanged and the rows stay on
     * their slots, so the unique (castle, slot) rule is never violated, even mid-update.
     */
    public void swapBuildings(CastleSlot first, CastleSlot second) {
        if (first == second) return;
        if (first.getCategory() != second.getCategory()) {
            throw new IllegalArgumentException("Buildings can only be swapped within the same category");
        }
        Building a = requireBuildingAt(first);
        Building b = requireBuildingAt(second);
        a.swapContentWith(b);
    }

    private Building requireBuildingAt(CastleSlot slot) {
        return getBuildingAt(slot)
                .orElseThrow(() -> new IllegalStateException("There is no building in slot " + slot));
    }

    // ----- Upgrades -----

    public boolean canUpgrade() {
        return castleLvl < MAX_CASTLE_LEVEL;
    }

    public void upgrade() {
        if (!canUpgrade()) {
            throw new IllegalStateException("Castle is already at max level");
        }
        this.castleLvl++;
        this.defenderPower += 10;
        this.maxHealthPoints += 100;
        this.healthPoints += 100;
    }

    // ----- Combat / repair -----

    public void takeDamage(double damage) {
        if (damage < 0) throw new IllegalArgumentException("Damage cannot be negative");
        this.healthPoints = Math.max(0, healthPoints - damage);
    }

    public void repair(double amount) {
        if (amount < 0) throw new IllegalArgumentException("Repair amount cannot be negative");
        this.healthPoints = Math.min(maxHealthPoints, healthPoints + amount);
    }

    public void fullRepair() {
        this.healthPoints = maxHealthPoints;
    }

    // Serialized as "destroyed"
    public boolean isDestroyed() {
        return healthPoints <= 0;
    }
}
