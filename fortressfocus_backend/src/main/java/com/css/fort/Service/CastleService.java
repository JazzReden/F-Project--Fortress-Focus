package com.css.fort.Service;

import com.css.fort.Config.CatalogSeeder;
import com.css.fort.Dto.CastleResponse;
import com.css.fort.Entity.BuildCost;
import com.css.fort.Entity.BuildingDefinition;
import com.css.fort.Entity.CastleBase;
import com.css.fort.Entity.CastleSlot;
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

import java.util.Comparator;
import java.util.List;

/**
 * Loads a player's castle and applies purchases. All balance changes and placements for one
 * request happen in a single transaction, so a purchase is either complete or not saved at all.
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

    /**
     * Creates the starter castle (Keep + one Housing) for a user. Used inside the registration
     * transaction, so the account, its materials and its castle are saved together.
     */
    public CastleBase createStarterCastle(User user) {
        return castles.save(new CastleBase(user, definition(CastleBase.KEEP_CODE), definition(CastleBase.HOUSING_CODE)));
    }

    /** Returns the player's castle, creating the starter castle first if the account has none (older accounts). */
    public CastleResponse getCastle(Long userId) {
        ensureCastle(userId);
        return tx.execute(status -> view(userId));
    }

    /**
     * Builds a catalog building in an empty slot: checks the slot and the rules (limits, second
     * housing), charges the player and places the building, all in one transaction.
     * 400 for an unknown slot or building, 409 for a rule or balance problem.
     */
    public CastleResponse build(Long userId, String slotId, String code) {
        ensureCastle(userId);
        CastleSlot slot;
        try {
            slot = CastleSlot.fromId(slotId);
        } catch (IllegalArgumentException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unknown castle slot.");
        }
        BuildingDefinition definition = definitions.findByCode(code == null ? "" : code.trim().toLowerCase())
                .filter(d -> !CastleBase.KEEP_CODE.equals(d.getCode()))
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Unknown building."));
        if (definition.getCategory() != slot.getCategory()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, definition.getName() + " cannot be built in that slot.");
        }

        try {
            return tx.execute(status -> {
                CastleBase castle = loadCastle(userId);
                if (!castle.isSlotEmpty(slot)) {
                    throw new ApiException(HttpStatus.CONFLICT, "That slot is already built.");
                }
                int built = count(castle, definition.getCode());
                String blocked = BuildRules.blockedReason(definition.getCode(), built, count(castle, CastleBase.HOUSING_CODE));
                if (blocked != null) {
                    throw new ApiException(HttpStatus.CONFLICT, blocked);
                }
                BuildCost cost = BuildRules.nextCost(definition, built);
                var materials = castle.getUser().getMaterials();
                if (!materials.canAffordBuilding(cost)) {
                    throw new ApiException(HttpStatus.CONFLICT, "You do not have enough materials to build " + definition.getName() + ".");
                }
                materials.spendBuildCost(cost);
                if (CastleBase.HOUSING_CODE.equals(definition.getCode())) {
                    castle.buildHousing(definition);
                } else {
                    castle.placeBuilding(definition, slot);
                }
                castles.flush(); // surface a version or unique-slot conflict here, not after returning
                return view(userId);
            });
        } catch (ObjectOptimisticLockingFailureException | DataIntegrityViolationException e) {
            // Two purchases at the same moment: the second one is refused instead of double-spending.
            throw new ApiException(HttpStatus.CONFLICT, "Your castle changed while building. Please try again.");
        }
    }

    /**
     * Rearranges the castle: swaps the buildings in two slots of the same category, or moves a
     * building into an empty slot of that category. Core buildings (Keep, Housing) cannot move.
     * Free of charge. 400 for unknown or mismatched slots, 409 for a rule problem.
     */
    public CastleResponse rearrange(Long userId, String fromId, String toId) {
        ensureCastle(userId);
        CastleSlot from;
        CastleSlot to;
        try {
            from = CastleSlot.fromId(fromId);
            to = CastleSlot.fromId(toId);
        } catch (IllegalArgumentException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unknown castle slot.");
        }
        if (from == to) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Pick two different slots.");
        }
        if (from.getCategory() != to.getCategory()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Buildings can only be rearranged within the same category.");
        }
        if (!from.getCategory().isBuildable()) {
            throw new ApiException(HttpStatus.CONFLICT, "The Keep and Housing cannot be moved.");
        }

        try {
            return tx.execute(status -> {
                CastleBase castle = loadCastle(userId);
                try {
                    if (castle.isSlotEmpty(to)) {
                        castle.moveBuilding(from, to);
                    } else {
                        castle.swapBuildings(from, to);
                    }
                } catch (IllegalStateException e) {
                    throw new ApiException(HttpStatus.CONFLICT, e.getMessage());
                }
                castles.flush();
                return view(userId);
            });
        } catch (ObjectOptimisticLockingFailureException | DataIntegrityViolationException e) {
            throw new ApiException(HttpStatus.CONFLICT, "Your castle changed. Please try again.");
        }
    }

    // ----- Internal helpers -----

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

    private CastleResponse view(Long userId) {
        CastleBase castle = loadCastle(userId);
        return CastleResponse.from(castle, castle.getUser().getMaterials(), options(castle));
    }

    /** Everything the player can build, with the price of the next copy and why it may be blocked. */
    private List<CastleResponse.BuildOptionResponse> options(CastleBase castle) {
        int housing = count(castle, CastleBase.HOUSING_CODE);
        return definitions.findAll().stream()
                .filter(d -> !CastleBase.KEEP_CODE.equals(d.getCode()))
                .sorted(Comparator.comparing(BuildingDefinition::getDefinitionId))
                .map(d -> {
                    int built = count(castle, d.getCode());
                    return new CastleResponse.BuildOptionResponse(
                            d.getCode(), d.getName(), d.getCategory().getId(), d.getSummary(),
                            CastleResponse.CostResponse.from(BuildRules.nextCost(d, built)), built,
                            BuildRules.blockedReason(d.getCode(), built, housing));
                })
                .toList();
    }

    /** How many buildings with this catalog code the castle has. */
    private static int count(CastleBase castle, String code) {
        return (int) castle.getBuildings().stream().filter(b -> b.getDefinition().getCode().equals(code)).count();
    }

    private CastleBase loadCastle(Long userId) {
        return castles.findByUserUserId(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Castle not found."));
    }

    private BuildingDefinition definition(String code) {
        return definitions.findByCode(code)
                .orElseThrow(() -> new IllegalStateException("Building catalog is missing \"" + code + "\""));
    }
}
