package com.css.fort.Dto;

import jakarta.validation.constraints.NotBlank;

/** The slot whose building should be upgraded one level, e.g. "slot-6". */
public record UpgradeRequest(@NotBlank String slotId) {}
