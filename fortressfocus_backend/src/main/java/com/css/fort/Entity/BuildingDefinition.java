package com.css.fort.Entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;

/**
 * Catalog entry, defined once and shared by all players: Wizard Tower, Quarry, Keep, ...
 * One row per entry in the frontend's BUILDINGS and CORE_BUILDINGS lists.
 * A player's actual placed building is the Building entity.
 *
 * Whether a building is locked is per player, so it is NOT stored here (see CastleBase.isUnlocked).
 * JSON shape: { id, name, category, summary, imageUrl, cost{...}, unlockedByDefault, baseHp, baseDamage, stat }.
 */
@Entity
@Table(
        name = "building_definition",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_building_definition_code", columnNames = "code"),
                @UniqueConstraint(name = "uk_building_definition_name", columnNames = "building_name")
        }
)
public class BuildingDefinition {

    @JsonIgnore
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long definitionId;

    // Stable slug the frontend uses as the building id: "wizard-tower", "quarry", "keep", ...
    @Column(nullable = false, length = 50)
    private String code;

    @Column(name = "building_name", nullable = false, length = 100)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private BuildingCategory category;

    // Short description shown on the build menu cards
    @Column(length = 500)
    private String summary;

    // Path or URL the React app uses for the tile image (the grid shows only the name for now)
    @Column(length = 255)
    private String imageUrl;

    @Embedded
    private BuildCost cost;

    // False for buildings the player must unlock first (Crossbow Tower, Tesla Tower)
    @Column(nullable = false)
    private boolean unlockedByDefault;

    @Column(nullable = false)
    private int baseHp;

    // Damage per second, defense buildings only (shown as "16 dps")
    @Column(nullable = false)
    private int baseDamage;

    // Display text for buildings without damage: "Produces stone", "Focus boost", ...
    @Column(length = 100)
    private String statLabel;

    protected BuildingDefinition() {}

    public BuildingDefinition(String code, String name, BuildingCategory category,
                              String summary, BuildCost cost, int baseHp) {
        if (code == null || code.isBlank() || name == null || name.isBlank()) {
            throw new IllegalArgumentException("Code and name are required");
        }
        if (category == null || cost == null) {
            throw new IllegalArgumentException("Category and cost are required");
        }
        if (baseHp <= 0) {
            throw new IllegalArgumentException("Base HP must be positive");
        }
        this.code = code.trim().toLowerCase();
        this.name = name.trim();
        this.category = category;
        this.summary = summary;
        this.cost = cost;
        this.baseHp = baseHp;
        this.unlockedByDefault = true;
    }

    // ----- Getters / setters -----

    public Long getDefinitionId() { return definitionId; }

    /** Serialized as "id" to match the frontend's building.id. */
    @JsonProperty("id")
    public String getCode() { return code; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public BuildingCategory getCategory() { return category; }

    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public BuildCost getCost() { return cost; }
    public void setCost(BuildCost cost) {
        if (cost == null) throw new IllegalArgumentException("Cost is required");
        this.cost = cost;
    }

    public boolean isUnlockedByDefault() { return unlockedByDefault; }
    public void setUnlockedByDefault(boolean unlockedByDefault) { this.unlockedByDefault = unlockedByDefault; }

    public int getBaseHp() { return baseHp; }

    public int getBaseDamage() { return baseDamage; }
    public void setBaseDamage(int baseDamage) {
        if (baseDamage < 0) throw new IllegalArgumentException("Damage cannot be negative");
        this.baseDamage = baseDamage;
    }

    public void setStatLabel(String statLabel) { this.statLabel = statLabel; }

    /**
     * The text the frontend shows under the building name ("16 dps", "Produces stone", ...).
     * Serialized as "stat". Defense buildings derive it from baseDamage, so it cannot go stale.
     */
    public String getStat() {
        if (baseDamage > 0) {
            return baseDamage + " dps";
        }
        return statLabel == null ? "" : statLabel;
    }

    /**
     * Price to upgrade a building of this type from currentLevel to the next level.
     * Level 1 -> 2 costs exactly the listed cost, level 2 -> 3 costs double, and so on.
     * This formula is an assumption: change it here if upgrades should scale differently.
     */
    public BuildCost getUpgradeCostFrom(int currentLevel) {
        if (currentLevel < 1) throw new IllegalArgumentException("Level must be at least 1");
        return cost.times(currentLevel);
    }

    // Catalog entries are identified by their unique code
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof BuildingDefinition other)) return false;
        return code != null && code.equals(other.getCode());
    }

    @Override
    public int hashCode() {
        return code == null ? 0 : code.hashCode();
    }
}
