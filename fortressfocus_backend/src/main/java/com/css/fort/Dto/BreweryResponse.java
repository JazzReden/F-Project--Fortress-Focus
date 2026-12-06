package com.css.fort.Dto;

import com.css.fort.Dto.UserResponse.MaterialsResponse;

/**
 * The Brewery page: whether a tonic is waiting, what brewing costs, and the player's balances.
 * boostPercent is the bonus the tonic adds to the next completed study quest.
 */
public record BreweryResponse(boolean boostActive, int boostPercent, int woodCost, int stoneCost,
                              MaterialsResponse materials) {
}
