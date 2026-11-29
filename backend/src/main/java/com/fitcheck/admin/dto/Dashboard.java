package com.fitcheck.admin.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Everything on the admin dashboard (Phase 8.5), in one response. AI costs are ESTIMATES from the
 * token counts the API reported and the prices in the settings; the Claude Console has the real bill.
 */
public record Dashboard(Users users, Content content, Ai ai, List<AiDay> aiByDay, List<TopAiUser> topAiUsers,
        SystemInfo system) {

    /** Accounts. "Active" = used the app (logged in or refreshed a session) in that window. */
    public record Users(long total, long confirmed, long unconfirmed, long frozen, long newLast7Days,
            long newLast30Days, long activeLast24Hours, long activeLast7Days, long activeLast30Days) {
    }

    /** What's stored across all accounts. */
    public record Content(long clothingItems, long outfits, long plannedOutfits, long stylePhotos, long usersWithStyle) {
    }

    /** Claude usage and estimated spend. Days are UTC. */
    public record Ai(String model, boolean configured, long requestsToday, BigDecimal costToday,
            long requestsLast30Days, long styleNotesLast30Days, BigDecimal costLast30Days, BigDecimal costAllTime) {
    }

    /** One UTC day of the last 30 (days without calls included, as zeros). */
    public record AiDay(LocalDate date, long suggestions, long styleNotes, long inputTokens, long outputTokens,
            BigDecimal costUsd) {
    }

    /** Biggest AI spenders over the last 30 days. userId/email are null for deleted accounts. */
    public record TopAiUser(UUID userId, String email, String username, long calls, BigDecimal costUsd) {
    }

    public record SystemInfo(Instant startedAt, long databaseSizeBytes, String javaVersion) {
    }
}
