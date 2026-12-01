package com.css.fort.Controller;

import com.css.fort.Dto.BuildRequest;
import com.css.fort.Dto.CastleResponse;
import com.css.fort.Dto.RearrangeRequest;
import jakarta.validation.Valid;
import com.css.fort.Service.CastleService;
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
        return castleService.getCastle((Long) authentication.getPrincipal());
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
}
