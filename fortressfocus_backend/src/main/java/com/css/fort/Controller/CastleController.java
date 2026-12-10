package com.css.fort.Controller;

import com.css.fort.Dto.BuildRequest;
import com.css.fort.Dto.CastleResponse;
import com.css.fort.Dto.EquipRequest;
import com.css.fort.Dto.RearrangeRequest;
import com.css.fort.Dto.UnequipRequest;
import com.css.fort.Dto.UpgradeRequest;
import com.css.fort.Exception.ApiException;
import jakarta.validation.Valid;
import com.css.fort.Service.CastleService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The signed-in player's castle. The user id comes from the session, never from the request. */
@RestController
@RequestMapping("/api/castle")
public class CastleController {

    private final CastleService castleService;

    public CastleController(CastleService castleService) {
        this.castleService = castleService;
    }

    /** Castle, slots and balances. */
    @GetMapping
    public CastleResponse get(Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        // Two requests paying out the same minute at once: the loser gets 409 and the retry (a new
        // transaction) finds it already paid. Each call to the service is its own transaction.
        for (int attempt = 1; ; attempt++) {
            try {
                return castleService.getCastle(userId);
            } catch (ApiException e) {
                if (e.getStatus() != HttpStatus.CONFLICT || attempt >= 3) throw e;
            }
        }
    }

    /** Builds {code} in {slotId}; returns the updated castle, options and balances. */
    @PostMapping("/build")
    public CastleResponse build(Authentication authentication, @Valid @RequestBody BuildRequest request) {
        return castleService.build((Long) authentication.getPrincipal(), request.slotId(), request.code());
    }

    /** Swaps two buildings of the same category (or moves one into an empty slot of that category). */
    @PostMapping("/rearrange")
    public CastleResponse rearrange(Authentication authentication, @Valid @RequestBody RearrangeRequest request) {
        return castleService.rearrange((Long) authentication.getPrincipal(), request.fromSlotId(), request.toSlotId());
    }

    /** Takes a defense or resource building off the grid into storage. */
    @PostMapping("/unequip")
    public CastleResponse unequip(Authentication authentication, @Valid @RequestBody UnequipRequest request) {
        return castleService.unequip((Long) authentication.getPrincipal(), request.slotId());
    }

    /** Places a stored building: into an empty slot, or swapped with the building in the given slot. */
    @PostMapping("/equip")
    public CastleResponse equip(Authentication authentication, @Valid @RequestBody EquipRequest request) {
        return castleService.equip((Long) authentication.getPrincipal(), request.storedId(), request.slotId());
    }

    /** Upgrades the building in a slot by one level (pays the upgrade cost). */
    @PostMapping("/upgrade")
    public CastleResponse upgrade(Authentication authentication, @Valid @RequestBody UpgradeRequest request) {
        return castleService.upgrade((Long) authentication.getPrincipal(), request.slotId());
    }
}
