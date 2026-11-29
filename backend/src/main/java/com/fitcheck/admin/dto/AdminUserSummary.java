package com.fitcheck.admin.dto;

import java.time.Instant;
import java.util.UUID;

/**
 * One account in the admin users list: everything EXCEPT secrets (no password hash, no 2-step
 * secret, no backup codes), plus counts of what's in it. Counts only: the admin pages never show
 * people's photos, outfits or style description (the owner's choice, for users' privacy).
 *
 * @param admin           this account is an admin (ADMIN_EMAILS + confirmed)
 * @param twoStepEnabled  2-step login is on (only admins can set it up)
 * @param aiRequestsToday AI stylist requests since midnight UTC
 */
public record AdminUserSummary(
        UUID id,
        String email,
        String username,
        String firstName,
        String lastName,
        boolean emailVerified,
        boolean profileComplete,
        boolean admin,
        boolean twoStepEnabled,
        boolean frozen,
        Instant frozenAt,
        String frozenReason,
        String theme,
        Instant createdAt,
        Instant lastLoginAt,
        Instant lastActiveAt,
        long clothingItems,
        long outfits,
        long plannedOutfits,
        long stylePhotos,
        long aiRequestsToday,
        long aiRequestsTotal) {
}
