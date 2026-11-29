package com.fitcheck.admin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Request bodies for admin actions on an account. */
public final class AdminRequests {

    private AdminRequests() {
    }

    /**
     * @param reason   why (kept in the audit log and shown on the admin pages; NOT sent to the user)
     * @param password the admin's own password, typed again because this is drastic
     */
    public record Freeze(
            @NotBlank(message = "Give a reason (it's kept in the admin log)")
            @Size(max = 500, message = "Keep the reason under 500 characters")
            String reason,
            @NotBlank(message = "Password is required") String password) {
    }

    /** @param password the admin's own password, typed again because this is drastic */
    public record ConfirmWithPassword(@NotBlank(message = "Password is required") String password) {
    }
}
