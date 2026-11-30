package com.css.fort.Dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

import java.util.Locale;

/**
 * Body of POST /api/auth/login. rememberMe is accepted but not used yet
 * (see backend.md, "Known gaps").
 */
public record LoginRequest(
        @NotBlank(message = "Enter your email.")
        String email,

        @NotEmpty(message = "Enter your password.")
        String password,

        boolean rememberMe
) {
    /** Normalizes the email the same way User does, so lookups match. */
    public LoginRequest {
        email = email == null ? null : email.trim().toLowerCase(Locale.ROOT);
    }

    /** Leaves the password out so it can never end up in a log line. */
    @Override
    public String toString() {
        return "LoginRequest[email=" + email + ", rememberMe=" + rememberMe + "]";
    }
}
