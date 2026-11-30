package com.css.fort.Entity;

import com.fasterxml.jackson.annotation.JsonValue;

/**
 * Building categories. The frontend (gameData.js) uses the lowercase ids, so JSON shows "defense",
 * "resource", "special" and "core". The database stores the enum name (DEFENSE, RESOURCE, ...).
 */
public enum BuildingCategory {
    DEFENSE("defense"),     // towers, ballista: shown in the Defense section of the build menu
    RESOURCE("resource"),   // quarry, lumber hut
    SPECIAL("special"),     // brewery, study hall
    CORE("core");           // keep and housing: structural, never in a build menu

    private final String id;

    BuildingCategory(String id) {
        this.id = id;
    }

    @JsonValue
    public String getId() {
        return id;
    }

    /** False for CORE: those buildings are pre-placed and cannot be built, moved or removed. */
    public boolean isBuildable() {
        return this != CORE;
    }

    /** Converts the frontend id ("defense") back to the enum, e.g. for a ?category= request parameter. */
    public static BuildingCategory fromId(String id) {
        for (BuildingCategory category : values()) {
            if (category.id.equalsIgnoreCase(id)) {
                return category;
            }
        }
        throw new IllegalArgumentException("Unknown building category: " + id);
    }
}
