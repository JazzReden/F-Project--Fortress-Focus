package com.css.fort.Entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

/**
 * A building taken off the castle grid (unequipped). It keeps its level and HP, does not
 * produce anything and can be placed again later. Lives in its own table so the building
 * table's slot column can stay required.
 */
@Entity
@Table(name = "stored_building")
public class StoredBuilding {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long storedId;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "castle_id", nullable = false)
    private CastleBase castle;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "definition_id", nullable = false)
    private BuildingDefinition definition;

    @Column(nullable = false)
    private int buildingLvl;

    @Column(nullable = false)
    private int buildingHp;

    @Column(nullable = false)
    private int maxBuildingHp;

    protected StoredBuilding() {}

    /** Copies a placed building's content (CastleBase removes the placed row). */
    StoredBuilding(CastleBase castle, Building building) {
        this.castle = castle;
        this.definition = building.getDefinition();
        this.buildingLvl = building.getBuildingLvl();
        this.buildingHp = building.getBuildingHp();
        this.maxBuildingHp = building.getMaxBuildingHp();
    }

    public Long getStoredId() { return storedId; }
    public BuildingDefinition getDefinition() { return definition; }
    public int getBuildingLvl() { return buildingLvl; }
    public int getBuildingHp() { return buildingHp; }
    public int getMaxBuildingHp() { return maxBuildingHp; }

    public int getMaxLevel() { return Building.maxLevelFor(definition.getCategory()); }
    public int getProductionPerMinute() { return Building.productionAt(definition.getCategory(), buildingLvl); }
    public int getStorageCapacity() { return Building.storageAt(definition.getCategory(), buildingLvl); }
    public String getStatLabel() { return definition.getStatAtLevel(buildingLvl); }

    void setCastle(CastleBase castle) { this.castle = castle; }

    /** Replaces the content (used when swapping with a placed building). */
    void setContent(BuildingDefinition definition, int lvl, int hp, int maxHp) {
        this.definition = definition;
        this.buildingLvl = lvl;
        this.buildingHp = hp;
        this.maxBuildingHp = maxHp;
    }
}
