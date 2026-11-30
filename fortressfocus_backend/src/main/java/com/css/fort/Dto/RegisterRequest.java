package com.css.fort.Dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.Locale;

/**
 * Body of POST /api/auth/register. "Display name" on the form is sent as username.
 * Limits match the User entity and the frontend's validation.js.
 */
public record RegisterRequest(
        @NotBlank(message = "Enter a display name.")
        @Size(min = 3, max = 30, message = "Use 3 to 30 characters.")
        String username,

        @NotBlank(message = "Enter your email.")
        @Size(max = 255, message = "Enter a valid email address.")
        @Pattern(regexp = "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$", message = "Enter a valid email address.")
        String email,

        @NotEmpty(message = "Enter a password.")
        @Size(min = 8, max = 128, message = "Use 8 to 128 characters.")
        String password
) {
    /** Trims the name and normalizes the email before validation runs. */
    public RegisterRequest {
        username = username == null ? null : username.trim();
        email = email == null ? null : email.trim().toLowerCase(Locale.ROOT);
    }

    /** Leaves the password out so it can never end up in a log line. */
    @Override
    public String toString() {
        return "RegisterRequest[username=" + username + ", email=" + email + "]";
    }
}
