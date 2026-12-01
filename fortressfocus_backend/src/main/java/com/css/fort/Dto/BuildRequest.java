package com.css.fort.Dto;

import jakarta.validation.constraints.NotBlank;

/** Which building to build and where: slot id ("slot-6") and catalog code ("quarry"). */
public record BuildRequest(@NotBlank String slotId, @NotBlank String code) {}
