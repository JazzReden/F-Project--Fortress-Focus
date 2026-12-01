package com.css.fort.Service;

import com.css.fort.Dto.CastleResponse;
import com.css.fort.Dto.CastleResponse.ProductionResponse;
import com.css.fort.Entity.BuildCost;
import com.css.fort.Entity.Building;
import com.css.fort.Entity.BuildingDefinition;
import com.css.fort.Entity.CastleBase;
import com.css.fort.Entity.CastleSlot;
import com.css.fort.Entity.Materials;
import com.css.fort.Entity.User;
import com.css.fort.Exception.ApiException;
import com.css.fort.Repository.BuildingDefinitionRepository;
import com.css.fort.Repository.CastleRepository;
import com.css.fort.Repository.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;

/**
 * Loads a player's castle and applies every change to it. Each request is ONE transaction:
 * production earned so far is paid out first, then the change is applied, so a purchase or a
 * move is either complete or not saved at all.
 */
@Service
public class CastleService {

    private final CastleRepository castles;
    private final UserRepository users;
    private final BuildingDefinitionRepository definitions;
    private final TransactionTemplate tx;

    public CastleService(CastleRepository castles, UserRepository users,
                         BuildingDefinitionRepository definitions, TransactionTemplate tx) {
        this.castles = castles;
        this.users = users;
        this.definitions = definitions;
        this.tx = tx;
    }

    /** A change to the castle, applied inside the transaction after production was paid out. */
    private interface Change {
        void apply(CastleBase castle);
    }

    /**
     * Creates the starter castle (Keep + one Housing) for a user. Used inside the registration
     * transaction, so the account, its materials and its castle are saved together.
     */
    public CastleBase createStarterCastle(User user) {
        return castles.save(new CastleBase(user, definition(CastleBase.KEEP_CODE), definition(CastleBase.HOUSING_CODE)));
    }

    /**
     * Returns the player's castle (creating the starter castle for older accounts) after paying out
     * production. The frontend calls this every minute, which is what makes resources arrive.
     */
    public CastleResponse getCastle(Long userId) {
        ensureCastle(userId);
        for (int attempt = 1; ; attempt++) {
            try {
                return change(userId, castle -> { });
            } catch (ApiException e) {
                // Two requests paid out the same minute at once; the retry finds it already paid.
                if (e.getStatus() != HttpStatus.CONFLICT || attempt >= 3) throw e;
            }
        }
    }

    /**
     * Builds a catalog building in an empty slot: checks the slot and the rules (limits, second
     * housing), charges the player and places the building.
     * 400 for an unknown slot or building, 409 for a rule or balance problem.
     */
    public CastleResponse build(Long userId, String slotId, String code) {
        ensureCastle(userId);
        CastleSlot slot = parseSlot(slotId);
        BuildingDefinition definition = definitions.findByCode(code == null ? "" : code.trim().toLowerCase())
                .filter(d -> !CastleBase.KEEP_CODE.equals(d.getCode()))
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Unknown building."));
        if (definition.getCategory() != slot.getCategory()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, definition.getName() + " cannot be built in that slot.");
        }

        return change(userId, castle -> {
            if (!castle.isSlotEmpty(slot)) {
                throw new ApiException(HttpStatus.CONFLICT, "That slot is already built.");
            }
            int owned = countOwned(castle, definition.getCode());
            String blocked = BuildRules.blockedReason(definition.getCode(), owned, countOwned(castle, CastleBase.HOUSING_CODE));
            if (blocked != null) {
                throw new ApiException(HttpStatus.CONFLICT, blocked);
            }
            BuildCost cost = BuildRules.nextCost(definition, owned);
            Materials materials = castle.getUser().getMaterials();
            if (!materials.canAffordBuilding(cost)) {
                throw new ApiException(HttpStatus.CONFLICT, "You do not have enough materials to build " + definition.getName() + ".");
            }
            materials.spendBuildCost(cost);
            if (CastleBase.HOUSING_CODE.equals(definition.getCode())) {
                castle.buildHousing(definition);
            } else {
                castle.placeBuilding(definition, slot);
            }
        });
    }

    /**
     * Swaps the buildings in two slots of the same category, or moves a building into an empty slot
     * of that category. Core buildings cannot move. Free. 400 for bad slots, 409 for a rule problem.
     */
    public CastleResponse rearrange(Long userId, String fromId, String toId) {
        ensureCastle(userId);
        CastleSlot from = parseSlot(fromId);
        CastleSlot to = parseSlot(toId);
        if (from == to) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Pick two different slots.");
        }
        if (from.getCategory() != to.getCategory()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Buildings can only be rearranged within the same category.");
        }
        if (!from.getCategory().isBuildable()) {
            throw new ApiException(HttpStatus.CONFLICT, "The Keep and Housing cannot be moved.");
        }
        return change(userId, castle -> {
            if (castle.isSlotEmpty(to)) {
                castle.moveBuilding(from, to);
            } else {
                castle.swapBuildings(from, to);
            }
        });
    }

    /**
     * Upgrades the building in a slot by one level and charges the upgrade cost. Resource buildings
     * stop at level 3 and defense at level 20; the Keep, Housing and special buildings stay at level 1.
     * Production earned so far is paid out first, at the old rate. 409 when maxed out or unaffordable.
     */
    public CastleResponse upgrade(Long userId, String slotId) {
        ensureCastle(userId);
        CastleSlot slot = parseSlot(slotId);
        return change(userId, castle -> {
            Building building = castle.getBuildingAt(slot)
                    .orElseThrow(() -> new ApiException(HttpStatus.CONFLICT, "There is no building in " + slot.getId()));
            if (building.isMaxLevel()) {
                throw new ApiException(HttpStatus.CONFLICT, building.getDefinition().getName()
                        + (building.getMaxLevel() == 1 ? " stays at level 1." : " is already at max level."));
            }
            BuildCost cost = building.getUpgradeCost();
            Materials materials = castle.getUser().getMaterials();
            if (!materials.canAffordBuilding(cost)) {
                throw new ApiException(HttpStatus.CONFLICT, "You do not have enough materials to upgrade " + building.getDefinition().getName() + ".");
            }
            materials.spendBuildCost(cost);
            building.lvlUp();
        });
    }

    /**
     * Takes the building in a slot off the grid into storage. Only defense and resource buildings
     * can be unequipped (not core, not special). It keeps its level and stops producing.
     */
    public CastleResponse unequip(Long userId, String slotId) {
        ensureCastle(userId);
        CastleSlot slot = parseSlot(slotId);
        return change(userId, castle -> castle.unequipBuildingAt(slot));
    }

    /**
     * Places a stored building. Without a slot it takes the first empty slot of its category; with
     * an occupied slot it swaps with that building (which goes to storage). 409 when there is no empty slot.
     */
    public CastleResponse equip(Long userId, Long storedId, String slotId) {
        ensureCastle(userId);
        CastleSlot slot = (slotId == null || slotId.isBlank()) ? null : parseSlot(slotId);
        return change(userId, castle -> castle.equipStored(storedId, slot));
    }

    // ----- Internal helpers -----

    /**
     * Runs one request: load the castle, pay out production, apply the change, save, answer.
     * Rule violations (IllegalStateException) become 409 and bad input (IllegalArgumentException) 400.
     * A version clash from two simultaneous requests becomes 409 so nothing is double-spent.
     */
    private CastleResponse change(Long userId, Change change) {
        try {
            return tx.execute(status -> {
                CastleBase castle = castles.findByUserUserId(userId)
                        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Castle not found."));
                int[] gained = settleProduction(castle);
                try {
                    change.apply(castle);
                } catch (IllegalStateException e) {
                    throw new ApiException(HttpStatus.CONFLICT, e.getMessage());
                } catch (IllegalArgumentException e) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, e.getMessage());
                }
                castles.flush(); // surface a version or unique-slot conflict here, not after returning
                return view(castle, gained);
            });
        } catch (ObjectOptimisticLockingFailureException | DataIntegrityViolationException e) {
            throw new ApiException(HttpStatus.CONFLICT, "Your castle changed. Please try again.");
        }
    }

    /**
     * Pays the player for every whole minute each equipped Quarry (stone) and Lumber Hut (wood) has
     * run since it was last paid, even while the player was away. Stone and wood stop at the storage
     * cap (the storage of the matching buildings, by level); balances already above the cap are never reduced.
     * Returns what was actually added: { stone, wood }.
     */
    private int[] settleProduction(CastleBase castle) {
        Instant now = Instant.now();
        long stone = 0;
        long wood = 0;
        int stoneCap = 0;
        int woodCap = 0;
        for (Building building : castle.getBuildings()) {
            String produces = BuildRules.produces(building.getDefinition().getCode());
            if (produces == null) continue;
            long earned = building.collectProductionMinutes(now) * building.getProductionPerMinute();
            if ("stone".equals(produces)) { stone += earned; stoneCap += building.getStorageCapacity(); }
            else { wood += earned; woodCap += building.getStorageCapacity(); }
        }
        Materials materials = castle.getUser().getMaterials();
        int addStone = (int) Math.min(stone, Math.max(0, stoneCap - materials.getStone()));
        int addWood = (int) Math.min(wood, Math.max(0, woodCap - materials.getWood()));
        if (addStone > 0) materials.addStone(addStone);
        if (addWood > 0) materials.addWood(addWood);
        return new int[] {addStone, addWood};
    }

    private CastleResponse view(CastleBase castle, int[] gained) {
        return CastleResponse.from(castle, castle.getUser().getMaterials(), options(castle), production(castle, gained));
    }

    /** Rates, caps and the countdown to the next payout for the frontend's indicator. */
    private ProductionResponse production(CastleBase castle, int[] gained) {
        Instant now = Instant.now();
        int stoneRate = 0;
        int woodRate = 0;
        int stoneCap = 0;
        int woodCap = 0;
        long next = -1;
        for (Building building : castle.getBuildings()) {
            String produces = BuildRules.produces(building.getDefinition().getCode());
            if (produces == null) continue;
            if ("stone".equals(produces)) {
                stoneRate += building.getProductionPerMinute();
                stoneCap += building.getStorageCapacity();
            } else {
                woodRate += building.getProductionPerMinute();
                woodCap += building.getStorageCapacity();
            }
            if (building.getLastProducedAt() != null) {
                long left = 60 - Duration.between(building.getLastProducedAt(), now).toSeconds();
                left = Math.max(1, Math.min(60, left));
                next = next < 0 ? left : Math.min(next, left);
            }
        }
        return new ProductionResponse(stoneRate, woodRate, stoneCap, woodCap, (int) next, gained[0], gained[1]);
    }

    /** Everything the player can build, with the price of the next copy and why it may be blocked. */
    private List<CastleResponse.BuildOptionResponse> options(CastleBase castle) {
        int housing = countOwned(castle, CastleBase.HOUSING_CODE);
        return definitions.findAll().stream()
                .filter(d -> !CastleBase.KEEP_CODE.equals(d.getCode()))
                .sorted(Comparator.comparing(BuildingDefinition::getDefinitionId))
                .map(d -> {
                    int owned = countOwned(castle, d.getCode());
                    return new CastleResponse.BuildOptionResponse(
                            d.getCode(), d.getName(), d.getCategory().getId(), d.getSummary(),
                            CastleResponse.CostResponse.from(BuildRules.nextCost(d, owned)), owned,
                            BuildRules.blockedReason(d.getCode(), owned, housing), d.getStatAtLevel(1));
                })
                .toList();
    }

    /** How many buildings with this catalog code the castle owns: placed on the grid plus stored. */
    private static int countOwned(CastleBase castle, String code) {
        long placed = castle.getBuildings().stream().filter(b -> b.getDefinition().getCode().equals(code)).count();
        long stored = castle.getStoredBuildings().stream().filter(b -> b.getDefinition().getCode().equals(code)).count();
        return (int) (placed + stored);
    }

    private CastleSlot parseSlot(String slotId) {
        try {
            return CastleSlot.fromId(slotId);
        } catch (IllegalArgumentException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unknown castle slot.");
        }
    }

    /** Inserts the starter castle when missing. A concurrent duplicate (unique user_id) is ignored. */
    private void ensureCastle(Long userId) {
        if (castles.existsByUserUserId(userId)) return;
        try {
            tx.executeWithoutResult(status -> {
                if (!castles.existsByUserUserId(userId)) {
                    User user = users.findById(userId)
                            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "You need to sign in."));
                    createStarterCastle(user);
                }
            });
        } catch (DataIntegrityViolationException e) {
            // Another request created it first; that is fine.
        }
    }

    private BuildingDefinition definition(String code) {
        return definitions.findByCode(code)
                .orElseThrow(() -> new IllegalStateException("Building catalog is missing \"" + code + "\""));
    }
}
