package com.css.fort.Entity;

import jakarta.persistence.*;

/**
 * Catalog entry: defined once (Watchtower, Brewery, Study Hut...) and shared by all players.
 * Feeds the Build Menu cards. A player's actual placed building is the Building entity.
 */
@Entity
@Table(
        name = "building_definition",
        uniqueConstraints = @UniqueConstraint(name = "uk_building_definition_name", columnNames = "building_name")
)
public class BuildingDefinition {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long definitionId;

    @Column(name = "building_name", nullable = false, length = 100)
    private String buildingName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private BuildingType buildingType;

    @Column(length = 500)
    private String buildingDesc;

    // Path or URL the React app uses for the card icon and the castle slot image
    @Column(length = 255)
    private String imageUrl;

    // Cost to place (0 for any material the building does not need)
    @Column(nullable = false)
    private int coinCost;

    @Column(nullable = false)
    private int stoneCost;

    @Column(nullable = false)
    private int woodCost;

    // Unlock requirement, e.g. "Requires 50 study sessions"
    @Column(nullable = false)
    private int requiredStudySessions;

    @Column(nullable = false)
    private int baseHp;

    // Category-specific stats shown on the cards
    @Column(nullable = false)
    private int baseDamage;            // defense buildings

    @Column(nullable = false)
    private int baseCapacity;          // resource buildings

    @Column(nullable = false)
    private int knowledgeBonusPercent; // special buildings, e.g. 5 = +5% knowledge per study session

    protected BuildingDefinition() {}

    public BuildingDefinition(String buildingName, BuildingType buildingType, String buildingDesc,
                              int coinCost, int stoneCost, int woodCost, int baseHp) {
        if (coinCost < 0 || stoneCost < 0 || woodCost < 0 || baseHp <= 0) {
            throw new IllegalArgumentException("Costs cannot be negative and base HP must be positive");
        }
        this.buildingName = buildingName;
        this.buildingType = buildingType;
        this.buildingDesc = buildingDesc;
        this.coinCost = coinCost;
        this.stoneCost = stoneCost;
        this.woodCost = woodCost;
        this.baseHp = baseHp;
    }

    public Long getDefinitionId() { return definitionId; }

    public String getBuildingName() { return buildingName; }
    public void setBuildingName(String buildingName) { this.buildingName = buildingName; }

    public BuildingType getBuildingType() { return buildingType; }

    public String getBuildingDesc() { return buildingDesc; }
    public void setBuildingDesc(String buildingDesc) { this.buildingDesc = buildingDesc; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public int getCoinCost() { return coinCost; }
    public int getStoneCost() { return stoneCost; }
    public int getWoodCost() { return woodCost; }
    public int getRequiredStudySessions() { return requiredStudySessions; }
    public int getBaseHp() { return baseHp; }
    public int getBaseDamage() { return baseDamage; }
    public int getBaseCapacity() { return baseCapacity; }
    public int getKnowledgeBonusPercent() { return knowledgeBonusPercent; }

    public void setRequiredStudySessions(int requiredStudySessions) {
        requireNotNegative(requiredStudySessions);
        this.requiredStudySessions = requiredStudySessions;
    }

    public void setBaseDamage(int baseDamage) {
        requireNotNegative(baseDamage);
        this.baseDamage = baseDamage;
    }

    public void setBaseCapacity(int baseCapacity) {
        requireNotNegative(baseCapacity);
        this.baseCapacity = baseCapacity;
    }

    public void setKnowledgeBonusPercent(int knowledgeBonusPercent) {
        requireNotNegative(knowledgeBonusPercent);
        this.knowledgeBonusPercent = knowledgeBonusPercent;
    }

    public boolean isUnlockedBy(int studySessionsCompleted) {
        return studySessionsCompleted >= requiredStudySessions;
    }

    private static void requireNotNegative(int value) {
        if (value < 0) throw new IllegalArgumentException("Value cannot be negative");
    }
}
