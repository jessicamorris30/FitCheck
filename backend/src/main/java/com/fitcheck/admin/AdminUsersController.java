package com.fitcheck.admin;

import com.fitcheck.admin.dto.AdminRequests;
import com.fitcheck.admin.dto.AdminUserDetail;
import com.fitcheck.admin.dto.AdminUserSummary;
import com.fitcheck.admin.dto.PageResponse;
import com.fitcheck.auth.AuthenticatedUser;
import com.fitcheck.common.exception.NotFoundException;
import com.fitcheck.user.User;
import com.fitcheck.user.UserRepository;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * User management under /api/admin/users. AdminGuard has already checked: admin, and 2-step code
 * entered. Freeze, force-reset and delete additionally need the admin's password typed again.
 */
@RestController
@RequestMapping("/api/admin/users")
public class AdminUsersController {

    private final AdminUsersService admin;
    private final AdminStepUp stepUp;
    private final UserRepository users;

    public AdminUsersController(AdminUsersService admin, AdminStepUp stepUp, UserRepository users) {
        this.admin = admin;
        this.stepUp = stepUp;
        this.users = users;
    }

    /**
     * GET /api/admin/users?q=&filter=all|frozen|unconfirmed&sort=newest|oldest|active|email&page=0&size=25
     * → one page of accounts (everything but secrets, plus counts).
     */
    @GetMapping
    public PageResponse<AdminUserSummary> list(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "all") String filter,
            @RequestParam(defaultValue = "newest") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size) {
        return admin.list(q, option(AdminUsersService.Filter.class, filter, "filter"),
                option(AdminUsersService.Sort.class, sort, "sort"), page, size);
    }

    /** "frozen" → Filter.FROZEN; anything unknown → 400 (not a 500). */
    private static <E extends Enum<E>> E option(Class<E> type, String value, String name) {
        try {
            return Enum.valueOf(type, value.trim().toUpperCase(java.util.Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new com.fitcheck.common.exception.BadRequestException("Unknown " + name + ": " + value);
        }
    }

    /** GET /api/admin/users/{id} → the account, active sessions, admin history. */
    @GetMapping("/{id}")
    public AdminUserDetail detail(@PathVariable UUID id) {
        return admin.detail(id);
    }

    /** POST /{id}/freeze {reason, password} → suspended (cut off at once), user emailed. */
    @PostMapping("/{id}/freeze")
    public AdminUserDetail freeze(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID id,
            @Valid @RequestBody AdminRequests.Freeze request) {
        User self = self(me);
        stepUp.requirePassword(self, request.password());
        return admin.freeze(self, id, request.reason());
    }

    /** POST /{id}/unfreeze → active again, user emailed. */
    @PostMapping("/{id}/unfreeze")
    public AdminUserDetail unfreeze(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID id) {
        return admin.unfreeze(self(me), id);
    }

    /** POST /{id}/force-password-reset {password} → old password stops working, reset link emailed. */
    @PostMapping("/{id}/force-password-reset")
    public AdminUserDetail forcePasswordReset(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID id,
            @Valid @RequestBody AdminRequests.ConfirmWithPassword request) {
        User self = self(me);
        stepUp.requirePassword(self, request.password());
        return admin.forcePasswordReset(self, id);
    }

    /** POST /{id}/sign-out → every session ended. */
    @PostMapping("/{id}/sign-out")
    public AdminUserDetail signOut(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID id) {
        return admin.signOutEverywhere(self(me), id);
    }

    /** POST /{id}/resend-confirmation → the confirmation email again (unconfirmed accounts only). */
    @PostMapping("/{id}/resend-confirmation")
    public AdminUserDetail resendConfirmation(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID id) {
        return admin.resendConfirmation(self(me), id);
    }

    /** DELETE /{id} {password} → 204, the account and everything in it deleted, user emailed. */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID id,
            @Valid @RequestBody AdminRequests.ConfirmWithPassword request) {
        User self = self(me);
        stepUp.requirePassword(self, request.password());
        admin.delete(self, id);
    }

    private User self(AuthenticatedUser me) {
        return users.findById(me.id()).orElseThrow(() -> new NotFoundException("User not found"));
    }
}
