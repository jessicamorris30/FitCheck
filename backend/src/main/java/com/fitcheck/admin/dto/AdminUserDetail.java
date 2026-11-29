package com.fitcheck.admin.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * One account in full, for its admin page: the summary, how many sessions are signed in right now,
 * and the admin actions taken on it (newest first).
 *
 * @param activeSessions devices currently signed in (unexpired, unrevoked refresh tokens)
 */
public record AdminUserDetail(AdminUserSummary user, long activeSessions, List<AuditEntry> history) {

    /** One line of the audit log. */
    public record AuditEntry(UUID id, String adminEmail, String action, String targetEmail, String details,
            Instant createdAt) {
    }
}
