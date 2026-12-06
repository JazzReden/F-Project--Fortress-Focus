package com.css.fort.Controller;

import com.css.fort.Dto.RaidResponse;
import com.css.fort.Service.RaidService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The signed-in player's raids (Levels page). The user id comes from the session, never the request. */
@RestController
@RequestMapping("/api/raids")
public class RaidController {

    private final RaidService raidService;

    public RaidController(RaidService raidService) {
        this.raidService = raidService;
    }

    /** Every stage in order, the player's gear, balances and XP. */
    @GetMapping
    public RaidResponse list(Authentication authentication) {
        return raidService.list((Long) authentication.getPrincipal());
    }

    /** Spends the entry cost and starts {code}. 409 when locked, already running, or unaffordable. */
    @PostMapping("/{code}/start")
    public RaidResponse start(Authentication authentication, @PathVariable String code) {
        return raidService.start((Long) authentication.getPrincipal(), code);
    }

    /** Pays out Knowledge, XP and gear for {code} and marks it cleared. 409 if it has not run long enough. */
    @PostMapping("/{code}/finish")
    public RaidResponse finish(Authentication authentication, @PathVariable String code) {
        return raidService.finish((Long) authentication.getPrincipal(), code);
    }

    /** Leaves {code} in progress with no reward; its entry cost is not refunded. */
    @PostMapping("/{code}/abandon")
    public RaidResponse abandon(Authentication authentication, @PathVariable String code) {
        return raidService.abandon((Long) authentication.getPrincipal(), code);
    }
}
