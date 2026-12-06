package com.css.fort.Controller;

import com.css.fort.Dto.BreweryResponse;
import com.css.fort.Service.BreweryService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The signed-in player's brewery. The user id comes from the session, never the request. */
@RestController
@RequestMapping("/api/brewery")
public class BreweryController {

    private final BreweryService breweryService;

    public BreweryController(BreweryService breweryService) {
        this.breweryService = breweryService;
    }

    /** Boost status, brew cost and balances. */
    @GetMapping
    public BreweryResponse get(Authentication authentication) {
        return breweryService.get((Long) authentication.getPrincipal());
    }

    /** Sacrifices wood and stone to brew a tonic for the next study quest. */
    @PostMapping("/brew")
    public BreweryResponse brew(Authentication authentication) {
        return breweryService.brew((Long) authentication.getPrincipal());
    }
}
