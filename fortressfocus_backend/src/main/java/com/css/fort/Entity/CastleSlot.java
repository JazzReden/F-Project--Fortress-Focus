package com.css.fort.Entity;

import com.fasterxml.jackson.annotation.JsonValue;

import java.util.ArrayList;
import java.util.List;

/**
 * The one fixed castle layout: 12 slots on a 5 x 3 grid (columns and rows are 1-based).
 * This mirrors CASTLE_SLOTS in the frontend's gameData.js, and each slot id ("slot-1" ...)
 * matches the frontend's slot ids. The layout is code, not data: the database only stores
 * which building sits in which slot.
 *
 *   col:    1         2         3         4         5
 *  row 1  DEFENSE    CORE      CORE      CORE      DEFENSE
 *  row 2  RESOURCE   SPECIAL   (keep)    SPECIAL   RESOURCE
 *  row 3  DEFENSE    RESOURCE  RESOURCE
 *
 * CORE slots hold the Keep (slot-3, two rows tall) and up to two Housing buildings (slot-2, slot-4).
 */
public enum CastleSlot {

    SLOT_1("slot-1", BuildingCategory.DEFENSE, 1, 1, 1),
    SLOT_2("slot-2", BuildingCategory.CORE, 2, 1, 1),      // Housing
    SLOT_3("slot-3", BuildingCategory.CORE, 3, 1, 2),      // Keep (spans rows 1 and 2)
    SLOT_4("slot-4", BuildingCategory.CORE, 4, 1, 1),      // Housing
    SLOT_5("slot-5", BuildingCategory.DEFENSE, 5, 1, 1),
    SLOT_6("slot-6", BuildingCategory.RESOURCE, 1, 2, 1),
    SLOT_7("slot-7", BuildingCategory.SPECIAL, 2, 2, 1),
    SLOT_8("slot-8", BuildingCategory.SPECIAL, 4, 2, 1),
    SLOT_9("slot-9", BuildingCategory.RESOURCE, 5, 2, 1),
    SLOT_10("slot-10", BuildingCategory.DEFENSE, 1, 3, 1),
    SLOT_11("slot-11", BuildingCategory.RESOURCE, 2, 3, 1),
    SLOT_12("slot-12", BuildingCategory.RESOURCE, 3, 3, 1);

    private final String id;
    private final BuildingCategory category;
    private final int col;
    private final int row;
    private final int rowSpan;

    CastleSlot(String id, BuildingCategory category, int col, int row, int rowSpan) {
        this.id = id;
        this.category = category;
        this.col = col;
        this.row = row;
        this.rowSpan = rowSpan;
    }

    /** The id the frontend uses ("slot-1"). This is also how a slot appears in JSON. */
    @JsonValue
    public String getId() { return id; }

    public BuildingCategory getCategory() { return category; }
    public int getCol() { return col; }
    public int getRow() { return row; }
    public int getRowSpan() { return rowSpan; }

    /** Looks a slot up by the frontend id, e.g. when React says "move the building in slot-6". */
    public static CastleSlot fromId(String id) {
        for (CastleSlot slot : values()) {
            if (slot.id.equals(id)) {
                return slot;
            }
        }
        throw new IllegalArgumentException("Unknown castle slot: " + id);
    }

    public static List<CastleSlot> forCategory(BuildingCategory category) {
        List<CastleSlot> result = new ArrayList<>();
        for (CastleSlot slot : values()) {
            if (slot.category == category) {
                result.add(slot);
            }
        }
        return result;
    }
}
