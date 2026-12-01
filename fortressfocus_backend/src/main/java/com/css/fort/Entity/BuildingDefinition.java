package com.css.fort.Entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;

/**
 * Catalog entry, defined once and shared by all players: Wizard Tower, Quarry, Keep, ...
 * One row per entry in the frontend's BUILDINGS and CORE_BUILDINGS lists.
 * A player's actual placed building is the Building entity.
 *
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

    // Defense buildings only: the level 1 label, "10 dps". Null for every other building.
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
     * The text the frontend shows under the building name. Serialized as "stat". Defense buildings
     * derive it from baseDamage ("10 dps"); every other building has none (empty string).
     */
    public String getStat() {
        return baseDamage > 0 ? getStatAtLevel(1) : "";
    }

    /**
     * Damage per second at a level: baseDamage plus one fifth of it for every level above 1 (whole
     * numbers when baseDamage is a multiple of 5). 0 for buildings that do not attack.
     */
    public int getDamageAtLevel(int level) {
        if (baseDamage <= 0) return 0;
        return baseDamage + (Math.max(1, level) - 1) * (baseDamage / 5);
    }

    /** "20 dps" for defense buildings at that level, null for all others (stat_label stays null). */
    public String getStatAtLevel(int level) {
        return baseDamage > 0 ? getDamageAtLevel(level) + " dps" : null;
    }

    /**
     * Price to upgrade a building of this type from currentLevel to the next level.
     * Defense: the build cost grows by half the base cost per level (x1.5 at level 1, x2 at level 2,
     * x2.5 ...), always rounded to a multiple of 5. Resource: 100 coins and 10 knowledge per current
     * level. Core and special buildings never upgrade. These formulas are assumptions: change them here.
     */
    public BuildCost getUpgradeCostFrom(int currentLevel) {
        if (currentLevel < 1) throw new IllegalArgumentException("Level must be at least 1");
        return switch (category) {
            case DEFENSE -> new BuildCost(
                    scaled(cost.getCoins(), currentLevel), scaled(cost.getKnowledge(), currentLevel),
                    scaled(cost.getStones(), currentLevel), scaled(cost.getWoods(), currentLevel));
            case RESOURCE -> new BuildCost(100 * currentLevel, 10 * currentLevel, 0, 0);
            default -> BuildCost.free();
        };
    }

    // base x (2 + level) / 2, rounded to the nearest multiple of 5
    private static int scaled(int base, int level) {
        return (int) (Math.round(base * (2 + level) / 2.0 / 5.0) * 5);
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
