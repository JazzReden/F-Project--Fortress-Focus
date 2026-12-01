package com.css.fort.Dto;

import jakarta.validation.constraints.NotBlank;

/** Swap (or move) the building in fromSlotId with the one in toSlotId, e.g. "slot-6" and "slot-9". */
public record RearrangeRequest(@NotBlank String fromSlotId, @NotBlank String toSlotId) {}
