package com.css.fort.Service;

import com.css.fort.Entity.BuildingDefinition;
import com.css.fort.Entity.CastleBase;
import com.css.fort.Entity.User;
import com.css.fort.Exception.ApiException;
import com.css.fort.Repository.BuildingDefinitionRepository;
import com.css.fort.Repository.CastleRepository;
import com.css.fort.Repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates the starter castle (Keep + one Housing). It is a separate bean because
 * {@link #ensureCastle} must run in its OWN transaction: if two requests try to create the same
 * castle at once, the loser fails on the unique user_id key, and that failure must not spoil the
 * main transaction of CastleService. Spring only starts a new transaction when the call goes
 * through another bean, which is why this is not a method of CastleService.
 */
@Service
public class CastleSetup {

    private final CastleRepository castles;
    private final UserRepository users;
    private final BuildingDefinitionRepository definitions;

    public CastleSetup(CastleRepository castles, UserRepository users, BuildingDefinitionRepository definitions) {
        this.castles = castles;
        this.users = users;
        this.definitions = definitions;
    }

    /** Joins the registration transaction, so the account, its materials and its castle are saved together. */
    public CastleBase createStarterCastle(User user) {
        return castles.save(new CastleBase(user, definition(CastleBase.KEEP_CODE), definition(CastleBase.HOUSING_CODE)));
    }

    /** Inserts the starter castle for an older account that has none. Always its own transaction. */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void ensureCastle(Long userId) {
        if (castles.existsByUserUserId(userId)) return;
        User user = users.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "You need to sign in."));
        createStarterCastle(user);
    }

    private BuildingDefinition definition(String code) {
        return definitions.findByCode(code)
                .orElseThrow(() -> new IllegalStateException("Building catalog is missing \"" + code + "\""));
    }
}
