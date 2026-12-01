package com.css.fort.Dto;

import com.css.fort.Dto.UserResponse.MaterialsResponse;
import com.css.fort.Entity.BuildCost;
import com.css.fort.Entity.Building;
import com.css.fort.Entity.CastleBase;
import com.css.fort.Entity.Materials;
import com.css.fort.Entity.StoredBuilding;
import com.css.fort.Service.BuildRules;

import java.util.List;

/**
 * The signed-in player's castle: stats, all 12 slots, the cost of the next housing and the
 * current balances (so the header can refresh after a purchase). Build it inside a transaction.
 */
public record CastleResponse(
        int castleLvl,
        int visualTier,
        int defenderPower,
        double healthPoints,
        double maxHealthPoints,
        List<SlotResponse> slots,
        List<BuildOptionResponse> options,
        List<StoredResponse> stored,
        ProductionResponse production,
        MaterialsResponse materials) {

    /** Cost shaped like the frontend's cost object. */
    public record CostResponse(int coins, int knowledge, int stones, int woods) {
        public static CostResponse from(BuildCost cost) {
            return new CostResponse(cost.getCoins(), cost.getKnowledge(), cost.getStones(), cost.getWoods());
        }
    }

    /** A placed building; null in a slot means the slot is empty. */
    public record BuildingResponse(Long buildingId, String code, String name, String category, String summary,
                                   int level, int hp, int maxHp, String produces, int perMinute, boolean canUnequip) {
        public static BuildingResponse from(Building b) {
            return new BuildingResponse(
                    b.getBuildingId(),
                    b.getDefinition().getCode(),
                    b.getDefinition().getName(),
                    b.getDefinition().getCategory().getId(),
                    b.getDefinition().getSummary(),
                    b.getBuildingLvl(), b.getBuildingHp(), b.getMaxBuildingHp(),
                    BuildRules.produces(b.getDefinition().getCode()),
                    BuildRules.produces(b.getDefinition().getCode()) == null ? 0 : BuildRules.PRODUCTION_PER_MINUTE,
                    CastleBase.canUnequip(b));
        }
    }

    /** An unequipped building waiting in storage. */
    public record StoredResponse(Long storedId, String code, String name, String category, String summary,
                                 int level, int hp, int maxHp, String produces, int perMinute) {
        public static StoredResponse from(StoredBuilding s) {
            String code = s.getDefinition().getCode();
            String produces = BuildRules.produces(code);
            return new StoredResponse(s.getStoredId(), code, s.getDefinition().getName(),
                    s.getDefinition().getCategory().getId(), s.getDefinition().getSummary(),
                    s.getBuildingLvl(), s.getBuildingHp(), s.getMaxBuildingHp(),
                    produces, produces == null ? 0 : BuildRules.PRODUCTION_PER_MINUTE);
        }
    }

    /**
     * Resource production: output per minute and storage cap (250 per equipped Quarry / Lumber Hut),
     * seconds until the next payout (-1 when nothing produces) and what THIS request just paid out.
     */
    public record ProductionResponse(int stonePerMinute, int woodPerMinute, int stoneCap, int woodCap,
                                     int secondsToNext, int gainedStone, int gainedWood) {}

    /** A building the player can build, with the price of the NEXT copy. lockedReason is null when buildable. */
    public record BuildOptionResponse(String code, String name, String category, String summary,
                                      CostResponse cost, int built, String lockedReason) {}

    /** One grid cell. canBuild is true for any empty slot. */
    public record SlotResponse(String id, int col, int row, int rowSpan, String category,
                               BuildingResponse building, boolean canBuild) {}

    public static CastleResponse from(CastleBase castle, Materials materials, List<BuildOptionResponse> options,
                                      ProductionResponse production) {
        List<SlotResponse> slots = castle.getSlots().stream()
                .map(s -> new SlotResponse(
                        s.id(), s.col(), s.row(), s.rowSpan(), s.category().getId(),
                        s.building() == null ? null : BuildingResponse.from(s.building()),
                        s.building() == null))
                .toList();
        return new CastleResponse(
                castle.getCastleLvl(), castle.getVisualTier(), castle.getDefenderPower(),
                castle.getHealthPoints(), castle.getMaxHealthPoints(),
                slots, options,
                castle.getStoredBuildings().stream().map(StoredResponse::from).toList(),
                production,
                MaterialsResponse.from(materials));
    }
}
