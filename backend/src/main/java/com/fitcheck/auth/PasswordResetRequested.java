package com.fitcheck.auth;

/**
 * Event: "a password reset email should go out". Published by PasswordResetService, sent after
 * the transaction commits by PasswordResetEmailListener (same pattern as email confirmation).
 */
public record PasswordResetRequested(String email, String resetUrl, boolean byAdmin) {

    /** A reset the user asked for themselves ("forgot password"). */
    public PasswordResetRequested(String email, String resetUrl) {
        this(email, resetUrl, false);
    }
}
