package com.css.fort.Service;

import com.css.fort.Entity.BuildCost;
import com.css.fort.Entity.BuildingDefinition;
import com.css.fort.Entity.CastleBase;

/**
 * The building rules in one place: how many of each building a castle may have and what the
 * next one costs. Base costs live in the catalog (CatalogSeeder); only the rules are here.
 */
public final class BuildRules {

    public static final String QUARRY = "quarry";
    public static final String LUMBER_HUT = "lumber-hut";

    /** Cost of the SECOND quarry or lumber hut: 10 knowledge, 100 coins. */
    public static final BuildCost SECOND_RESOURCE_COST = new BuildCost(100, 10, 0, 0);

    /** Resource buildings pay out this much every minute. */
    public static final int PRODUCTION_PER_MINUTE = 10;

    /** Each Quarry stores up to this much stone, each Lumber Hut this much wood. */
    public static final int CAPACITY_PER_BUILDING = 250;

    private BuildRules() {}

    /** What a building produces: "stone" for a Quarry, "wood" for a Lumber Hut, otherwise null. */
    public static String produces(String code) {
        return switch (code) {
            case QUARRY -> "stone";
            case LUMBER_HUT -> "wood";
            default -> null;
        };
    }

    /** Most copies of a building one castle may own, equipped or stored (slot count limits the rest). */
    public static int maxCount(String code) {
        return switch (code) {
            case CastleBase.HOUSING_CODE, QUARRY, LUMBER_HUT -> 2;
            case "study-hall", "brewery" -> 1;
            case "wizard-tower", "archer-tower", "ballista", "crossbow-tower", "tesla-tower" -> 1; // one of each defense type
            default -> Integer.MAX_VALUE;
        };
    }

    /** True for buildings whose second copy needs the second Housing first. */
    public static boolean needsSecondHousingForSecond(String code) {
        return QUARRY.equals(code) || LUMBER_HUT.equals(code);
    }

    /** What the next copy costs, given how many the castle already has. */
    public static BuildCost nextCost(BuildingDefinition definition, int alreadyBuilt) {
        if (needsSecondHousingForSecond(definition.getCode()) && alreadyBuilt >= 1) {
            return SECOND_RESOURCE_COST;
        }
        return definition.getCost();
    }

    /**
     * Why the next copy cannot be built right now, or null when it can.
     * Affordability is checked separately when paying.
     */
    public static String blockedReason(String code, int alreadyBuilt, int housingBuilt) {
        if (alreadyBuilt >= maxCount(code)) {
            return "Already built.";
        }
        if (needsSecondHousingForSecond(code) && alreadyBuilt >= 1 && housingBuilt < 2) {
            return "Build your second Housing first.";
        }
        return null;
    }
}
