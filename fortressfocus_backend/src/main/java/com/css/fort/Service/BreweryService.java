package com.css.fort.Service;

import com.css.fort.Dto.BreweryResponse;
import com.css.fort.Dto.UserResponse.MaterialsResponse;
import com.css.fort.Entity.Materials;
import com.css.fort.Entity.User;
import com.css.fort.Exception.ApiException;
import com.css.fort.Repository.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The Brewery: sacrifice wood and stone to brew a tonic that boosts the knowledge earned by the
 * next completed study quest. The boost is a flag on the users table (users.knowledge_boost);
 * StudySessionService uses it up. One tonic at a time, so materials are never wasted.
 */
@Service
public class BreweryService {

    /** Wood sacrificed per brew. */
    public static final int WOOD_COST = 50;
    /** Stone sacrificed per brew. */
    public static final int STONE_COST = 50;
    /** Extra knowledge a boosted quest earns, as a percentage of its normal reward. */
    public static final int BOOST_PERCENT = 50;

    private final UserRepository userRepository;

    public BreweryService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    /**
     * Knowledge for a quest with the boost: the normal reward plus 50% of it, rounded down to a
     * whole number (integer division), e.g. 25 -> 37, 5 -> 7, 1 -> 1.
     */
    public static int boostedKnowledge(int baseKnowledge) {
        return baseKnowledge + (baseKnowledge * BOOST_PERCENT) / 100;
    }

    @Transactional(readOnly = true)
    public BreweryResponse get(Long userId) {
        return toResponse(findUser(userId));
    }

    /** Pays the wood and stone and arms the boost. 409 when a tonic is already waiting or the player is short. */
    @Transactional
    public BreweryResponse brew(Long userId) {
        User user = findUser(userId);
        if (user.hasKnowledgeBoost()) {
            throw new ApiException(HttpStatus.CONFLICT, "A tonic is already waiting for your next study quest.");
        }
        Materials materials = user.getMaterials();
        if (materials.getWood() < WOOD_COST) {
            throw new ApiException(HttpStatus.CONFLICT, "Not enough wood to brew.");
        }
        if (materials.getStone() < STONE_COST) {
            throw new ApiException(HttpStatus.CONFLICT, "Not enough stone to brew.");
        }
        materials.spendWood(WOOD_COST);
        materials.spendStone(STONE_COST);
        user.activateKnowledgeBoost();
        try {
            userRepository.saveAndFlush(user);
        } catch (ObjectOptimisticLockingFailureException | DataIntegrityViolationException e) {
            // Two requests changed the same balances at once; the player can simply try again.
            throw new ApiException(HttpStatus.CONFLICT, "Your materials changed. Please try again.");
        }
        return toResponse(user);
    }

    private BreweryResponse toResponse(User user) {
        return new BreweryResponse(user.hasKnowledgeBoost(), BOOST_PERCENT, WOOD_COST, STONE_COST,
                MaterialsResponse.from(user.getMaterials()));
    }

    private User findUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Account not found."));
    }
}
