package com.css.fort.Exception;

import org.springframework.http.HttpStatus;

import java.util.Map;

/** An error the client should see: an HTTP status, a message and optional per-field messages. */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final Map<String, String> fieldErrors;

    public ApiException(HttpStatus status, String message) {
        this(status, message, Map.of());
    }

    public ApiException(HttpStatus status, String message, Map<String, String> fieldErrors) {
        super(message);
        this.status = status;
        this.fieldErrors = fieldErrors;
    }

    public HttpStatus getStatus() { return status; }

    public Map<String, String> getFieldErrors() { return fieldErrors; }
}
