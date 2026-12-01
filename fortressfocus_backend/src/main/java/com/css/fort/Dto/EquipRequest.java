package com.css.fort.Dto;

import jakarta.validation.constraints.NotNull;

/**
 * Places a stored building. slotId is optional: leave it out to use the first empty slot of the
 * building's category, or give an occupied slot to swap with the building there.
 */
public record EquipRequest(@NotNull Long storedId, String slotId) {}
