package com.css.fort.Dto;

import java.util.Map;

/**
 * Error body the frontend's client.js understands: a message for the form, plus
 * fieldErrors keyed by field name (username, email, password) to show under each input.
 */
public record ErrorResponse(String message, Map<String, String> fieldErrors) {

    /** Error with no per-field details. */
    public static ErrorResponse of(String message) {
        return new ErrorResponse(message, Map.of());
    }
}
