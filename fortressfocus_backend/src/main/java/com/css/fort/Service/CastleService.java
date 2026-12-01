package com.css.fort.Service;

import com.css.fort.Config.CatalogSeeder;
import com.css.fort.Dto.CastleResponse;
import com.css.fort.Entity.BuildCost;
import com.css.fort.Entity.BuildingDefinition;
import com.css.fort.Entity.CastleBase;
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
     * Builds the second Housing: checks there is a free housing slot, charges the player
     * (coins, stone, wood) and places the building, all in one transaction.
     * 409 when it is already built or the player cannot afford it.
     */
    public CastleResponse buildHousing(Long userId) {
        ensureCastle(userId);
        try {
            return tx.execute(status -> {
                CastleBase castle = loadCastle(userId);
                if (!castle.canBuildHousing()) {
                    throw new ApiException(HttpStatus.CONFLICT, "Both housing slots are already built.");
                }
                BuildingDefinition housing = definition(CastleBase.HOUSING_CODE);
                BuildCost cost = housing.getCost();
                var materials = castle.getUser().getMaterials();
                if (!materials.canAffordBuilding(cost)) {
                    throw new ApiException(HttpStatus.CONFLICT, "You do not have enough materials to build Housing.");
                }
                materials.spendBuildCost(cost);
                castle.buildHousing(housing);
                castles.flush(); // surface a version or unique-slot conflict here, not after returning
                return view(userId);
            });
        } catch (ObjectOptimisticLockingFailureException | DataIntegrityViolationException e) {
            // Two purchases at the same moment: the second one is refused instead of double-spending.
            throw new ApiException(HttpStatus.CONFLICT, "Your castle changed while building. Please try again.");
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
        return CastleResponse.from(castle, castle.getUser().getMaterials(), definition(CastleBase.HOUSING_CODE).getCost());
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
