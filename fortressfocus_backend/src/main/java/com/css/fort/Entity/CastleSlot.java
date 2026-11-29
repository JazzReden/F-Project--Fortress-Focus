package com.css.fort.Entity;

/**
 * The fixed castle layout. There is only one layout, so it is a constant, not a table.
 * Each slot belongs to exactly one building category. The constant name (e.g. DEFENSE_1)
 * is the slot id shared by the database, the API and the React grid.
 */
public enum CastleSlot {

    // Defense: top-left, top-right, bottom-left
    DEFENSE_1(BuildingType.DEFENSE),
    DEFENSE_2(BuildingType.DEFENSE),
    DEFENSE_3(BuildingType.DEFENSE),

    // Resource: row 2 left edge, row 2 right edge, row 3 columns 2 and 3
    RESOURCE_1(BuildingType.RESOURCE),
    RESOURCE_2(BuildingType.RESOURCE),
    RESOURCE_3(BuildingType.RESOURCE),
    RESOURCE_4(BuildingType.RESOURCE),

    // Special: columns 2 and 4 of rows 1 and 2
    SPECIAL_1(BuildingType.SPECIAL),
    SPECIAL_2(BuildingType.SPECIAL),
    SPECIAL_3(BuildingType.SPECIAL),
    SPECIAL_4(BuildingType.SPECIAL),

    // Main building (Keep): center, spans rows 1 and 2. Locked in place.
    MAIN_1(BuildingType.MAIN);

    private final BuildingType category;

    CastleSlot(BuildingType category) {
        this.category = category;
    }

    public BuildingType getCategory() {
        return category;
    }

    public boolean accepts(BuildingType type) {
        return category == type;
    }
}
