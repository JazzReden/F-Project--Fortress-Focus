package com.css.fort.Entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.EnumMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

/**
 * One castle per user, with the single fixed layout described in CastleSlot.
 * The database only stores which Building sits in which slot (empty slots have no row)
 * and which locked buildings this player has unlocked.
 */
@Entity
@Table(name = "castle_base")
public class CastleBase {

    public static final int MAX_CASTLE_LEVEL = 50;
    public static final int STARTING_DEFENDER_POWER = 100;
    public static final double STARTING_HEALTH = 1000;

    // Catalog codes of the two core buildings every castle starts with
    public static final String KEEP_CODE = "keep";
    public static final String HOUSING_CODE = "housing";

    private static final CastleSlot KEEP_SLOT = CastleSlot.SLOT_3;
    private static final List<CastleSlot> HOUSING_SLOTS = List.of(CastleSlot.SLOT_2, CastleSlot.SLOT_4);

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

    // Buildings taken off the grid (unequipped). They produce nothing but still count towards limits.
    @JsonIgnore
    @OneToMany(mappedBy = "castle", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("storedId ASC")
    private List<StoredBuilding> storedBuildings = new ArrayList<>();

    // Locked buildings this player has unlocked (buildings with unlockedByDefault are always available)
    @JsonIgnore
    @ManyToMany
    @JoinTable(
            name = "castle_unlocked_building",
            joinColumns = @JoinColumn(name = "castle_id"),
            inverseJoinColumns = @JoinColumn(name = "definition_id")
    )
    private Set<BuildingDefinition> unlockedBuildings = new HashSet<>();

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
     * Creates the starter castle: the Keep in slot-3 and ONE Housing in slot-2. Every other slot
     * (including the second housing slot, slot-4) starts empty. Call this once at signup, passing
     * the catalog entries with codes "keep" and "housing".
     */
    public CastleBase(User user, BuildingDefinition keep, BuildingDefinition housing) {
        requireCoreBuilding(keep, KEEP_CODE);
        requireCoreBuilding(housing, HOUSING_CODE);
        this.user = user;
        this.visualTier = 1;
        this.castleLvl = 1;
        this.defenderPower = STARTING_DEFENDER_POWER;
        this.maxHealthPoints = STARTING_HEALTH;
        this.healthPoints = STARTING_HEALTH;
        place(keep, KEEP_SLOT);
        place(housing, HOUSING_SLOTS.get(0));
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

    // Read-only list for services. The frontend gets getSlots() instead (this field is hidden from JSON).
    public List<Building> getBuildings() { return Collections.unmodifiableList(buildings); }

    public List<StoredBuilding> getStoredBuildings() { return Collections.unmodifiableList(storedBuildings); }

    // ----- Slot view for the frontend -----

    /**
     * One grid cell, shaped like the frontend's CASTLE_SLOTS entries ({ id, buildingId, col, row, rowSpan })
     * plus the slot category and the full placed building. buildingId and building are null for an empty slot.
     */
    public record SlotView(String id, int col, int row, int rowSpan,
                           BuildingCategory category, String buildingId, Building building) {}

    /**
     * All 12 slots in layout order, each with its occupant (or null). React draws the grid from
     * this list and highlights tiles by category. Reads the lazy buildings list, so call it
     * inside a transaction.
     */
    public List<SlotView> getSlots() {
        Map<CastleSlot, Building> bySlot = new EnumMap<>(CastleSlot.class);
        for (Building building : buildings) {
            bySlot.put(building.getSlot(), building);
        }
        List<SlotView> views = new ArrayList<>();
        for (CastleSlot slot : CastleSlot.values()) {
            Building building = bySlot.get(slot);
            views.add(new SlotView(
                    slot.getId(), slot.getCol(), slot.getRow(), slot.getRowSpan(),
                    slot.getCategory(),
                    building == null ? null : building.getDefinition().getCode(),
                    building));
        }
        return views;
    }

    // ----- Locked / unlocked buildings -----

    public boolean isUnlocked(BuildingDefinition definition) {
        return definition.isUnlockedByDefault() || unlockedBuildings.contains(definition);
    }

    /**
     * Marks a locked building as available to this player (the frontend's Unlock button).
     * Charging the player belongs in the service, in the same transaction.
     */
    public void unlock(BuildingDefinition definition) {
        if (isUnlocked(definition)) {
            throw new IllegalStateException(definition.getName() + " is already unlocked");
        }
        unlockedBuildings.add(definition);
    }

    // ----- Slots and buildings -----

    public Optional<Building> getBuildingAt(CastleSlot slot) {
        return buildings.stream().filter(b -> b.getSlot() == slot).findFirst();
    }

    public boolean isSlotEmpty(CastleSlot slot) {
        return getBuildingAt(slot).isEmpty();
    }

    /**
     * Places a new building into an empty slot of the matching category. The building must be
     * buildable (not core) and unlocked for this player. Charging the player (Materials.spendBuildCost)
     * belongs in the service, in the same transaction.
     */
    public Building placeBuilding(BuildingDefinition definition, CastleSlot slot) {
        if (definition == null || slot == null) {
            throw new IllegalArgumentException("Building and slot are required");
        }
        if (!definition.getCategory().isBuildable()) {
            throw new IllegalArgumentException("Core buildings cannot be placed");
        }
        if (!isUnlocked(definition)) {
            throw new IllegalStateException(definition.getName() + " is locked");
        }
        return place(definition, slot);
    }

    /** True while one of the two housing slots (slot-2, slot-4) is still empty. */
    public boolean canBuildHousing() {
        return HOUSING_SLOTS.stream().anyMatch(this::isSlotEmpty);
    }

    /**
     * Builds a Housing in the first empty housing slot and returns it. Charging the player
     * (Materials.spendBuildCost) belongs in the service, in the same transaction.
     */
    public Building buildHousing(BuildingDefinition housing) {
        requireCoreBuilding(housing, HOUSING_CODE);
        for (CastleSlot slot : HOUSING_SLOTS) {
            if (isSlotEmpty(slot)) {
                return place(housing, slot);
            }
        }
        throw new IllegalStateException("Both housing slots are already built");
    }

    /** Removes a building from its slot. Core buildings cannot be removed. */
    public void removeBuildingAt(CastleSlot slot) {
        Building building = requireBuildingAt(slot);
        requireNotCore(building);
        buildings.remove(building);
        building.setCastle(null);
    }

    /** True for buildings that may be taken off the grid: defense and resource buildings (not core, not special). */
    public static boolean canUnequip(Building building) {
        BuildingCategory category = building.getDefinition().getCategory();
        return category == BuildingCategory.DEFENSE || category == BuildingCategory.RESOURCE;
    }

    /** Takes the building out of its slot into storage (keeps level and HP). Core and special buildings stay. */
    public StoredBuilding unequipBuildingAt(CastleSlot slot) {
        Building building = requireBuildingAt(slot);
        requireNotCore(building);
        if (!canUnequip(building)) {
            throw new IllegalStateException(building.getDefinition().getName() + " cannot be unequipped");
        }
        buildings.remove(building);
        building.setCastle(null);
        StoredBuilding stored = new StoredBuilding(this, building);
        storedBuildings.add(stored);
        return stored;
    }

    /**
     * Places a stored building on the grid. With no slot it goes into the first empty slot of its
     * category; with a slot that is occupied the two swap (the occupant goes to storage).
     */
    public Building equipStored(Long storedId, CastleSlot slot) {
        StoredBuilding stored = storedBuildings.stream()
                .filter(s -> Objects.equals(s.getStoredId(), storedId))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("That unequipped building was not found"));
        BuildingCategory category = stored.getDefinition().getCategory();
        if (slot == null) {
            slot = firstEmptySlot(category)
                    .orElseThrow(() -> new IllegalStateException("No empty " + category.getId() + " slot. Choose a building to swap with."));
        }
        if (slot.getCategory() != category) {
            throw new IllegalArgumentException(stored.getDefinition().getName() + " cannot go in a " + slot.getCategory().getId() + " slot");
        }
        Optional<Building> occupant = getBuildingAt(slot);
        if (occupant.isEmpty()) {
            storedBuildings.remove(stored);
            stored.setCastle(null);
            Building placed = new Building(stored, slot);
            buildings.add(placed);
            placed.setCastle(this);
            return placed;
        }
        Building current = occupant.get();
        requireNotCore(current);
        current.swapContentWithStored(stored);
        return current;
    }

    private Optional<CastleSlot> firstEmptySlot(BuildingCategory category) {
        for (CastleSlot candidate : CastleSlot.values()) {
            if (candidate.getCategory() == category && isSlotEmpty(candidate)) return Optional.of(candidate);
        }
        return Optional.empty();
    }

    /** Moves a building to an empty slot of the same category. Core buildings cannot move. */
    public void moveBuilding(CastleSlot from, CastleSlot to) {
        if (from == to) return;
        Building building = requireBuildingAt(from);
        requireNotCore(building);
        if (from.getCategory() != to.getCategory()) {
            throw new IllegalArgumentException("Buildings can only move within the same category");
        }
        if (!isSlotEmpty(to)) {
            throw new IllegalStateException("Slot " + to.getId() + " is occupied, use swapBuildings instead");
        }
        building.moveTo(to);
    }

    /**
     * Swaps two buildings of the same category (the frontend's Rearrange mode). The contents are
     * exchanged and the rows stay on their slots, so the unique (castle, slot) rule is never violated.
     */
    public void swapBuildings(CastleSlot first, CastleSlot second) {
        if (first == second) return;
        if (first.getCategory() != second.getCategory()) {
            throw new IllegalArgumentException("Buildings can only be swapped within the same category");
        }
        Building a = requireBuildingAt(first);
        Building b = requireBuildingAt(second);
        requireNotCore(a);
        requireNotCore(b);
        a.swapContentWith(b);
    }

    // ----- Internal helpers -----

    private Building place(BuildingDefinition definition, CastleSlot slot) {
        if (!isSlotEmpty(slot)) {
            throw new IllegalStateException("Slot " + slot.getId() + " is already occupied");
        }
        Building building = new Building(definition, slot); // checks the category matches the slot
        buildings.add(building);
        building.setCastle(this);
        return building;
    }

    private Building requireBuildingAt(CastleSlot slot) {
        return getBuildingAt(slot)
                .orElseThrow(() -> new IllegalStateException("There is no building in " + slot.getId()));
    }

    private static void requireNotCore(Building building) {
        if (building.isCore()) {
            throw new IllegalStateException("Core buildings are fixed and cannot be moved or removed");
        }
    }

    private static void requireCoreBuilding(BuildingDefinition definition, String expectedCode) {
        if (definition == null
                || definition.getCategory() != BuildingCategory.CORE
                || !expectedCode.equals(definition.getCode())) {
            throw new IllegalArgumentException("Expected the core building with code \"" + expectedCode + "\"");
        }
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
