package com.css.fort.Dto;

import jakarta.validation.constraints.NotBlank;

/** The slot whose building goes to storage, e.g. "slot-6". */
public record UnequipRequest(@NotBlank String slotId) {}
