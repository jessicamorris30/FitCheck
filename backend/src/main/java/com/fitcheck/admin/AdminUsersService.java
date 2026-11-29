package com.fitcheck.admin;

import com.fitcheck.admin.dto.AdminUserDetail;
import com.fitcheck.admin.dto.AdminUserSummary;
import com.fitcheck.admin.dto.PageResponse;
import com.fitcheck.auth.EmailVerificationService;
import com.fitcheck.auth.PasswordResetService;
import com.fitcheck.auth.RefreshTokenService;
import com.fitcheck.common.exception.BadRequestException;
import com.fitcheck.common.exception.ConflictException;
import com.fitcheck.common.exception.NotFoundException;
import com.fitcheck.email.AccountNoticeRequested;
import com.fitcheck.email.EmailSender.AccountNotice;
import com.fitcheck.user.AccountDeletionService;
import com.fitcheck.user.User;
import com.fitcheck.user.UserRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.TypedQuery;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * User management for admins (Phase 8.3): the users list, one user's page, and the actions.
 *
 * <p>Every action: refuses to touch the admin's own account (so an admin can't lock themselves
 * out from here), is written to the audit log in the same transaction, and (where it affects the
 * user) emails them after it's saved. Freeze, force-reset and delete also need the admin's own
 * password typed again (checked by the controller via {@link AdminStepUp} before calling these).
 */
@Service
public class AdminUsersService {

    public static final int MAX_PAGE_SIZE = 100;

    /** How the list can be sorted (the "sort" parameter). */
    public enum Sort { NEWEST, OLDEST, ACTIVE, EMAIL }

    /** Which accounts to show (the "filter" parameter). */
    public enum Filter { ALL, FROZEN, UNCONFIRMED }

    @PersistenceContext
    private EntityManager em;

    private final UserRepository users;
    private final AdminAccess adminAccess;
    private final AdminAudit audit;
    private final AdminAuditRepository auditEntries;
    private final FrozenAccounts frozenAccounts;
    private final RefreshTokenService refreshTokens;
    private final PasswordResetService passwordReset;
    private final EmailVerificationService emailVerification;
    private final AccountDeletionService accountDeletion;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    public AdminUsersService(UserRepository users, AdminAccess adminAccess, AdminAudit audit,
            AdminAuditRepository auditEntries, FrozenAccounts frozenAccounts, RefreshTokenService refreshTokens,
            PasswordResetService passwordReset, EmailVerificationService emailVerification,
            AccountDeletionService accountDeletion, ApplicationEventPublisher events, Clock clock) {
        this.users = users;
        this.adminAccess = adminAccess;
        this.audit = audit;
        this.auditEntries = auditEntries;
        this.frozenAccounts = frozenAccounts;
        this.refreshTokens = refreshTokens;
        this.passwordReset = passwordReset;
        this.emailVerification = emailVerification;
        this.accountDeletion = accountDeletion;
        this.events = events;
        this.clock = clock;
    }

    // ---------------------------------------------------------------- reading

    /**
     * One page of accounts.
     *
     * @param search matched against email, username, first and last name (any part, any case); blank = all
     */
    @Transactional(readOnly = true)
    public PageResponse<AdminUserSummary> list(String search, Filter filter, Sort sort, int page, int size) {
        int safeSize = Math.clamp(size, 1, MAX_PAGE_SIZE);
        int safePage = Math.max(0, page);

        StringBuilder where = new StringBuilder(" where 1 = 1");
        String term = search == null || search.isBlank() ? null
                : "%" + search.trim().toLowerCase(Locale.ROOT).replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
        if (term != null) {
            where.append(" and (lower(u.email) like :term escape '\\' or lower(coalesce(u.username, '')) like :term escape '\\'"
                    + " or lower(coalesce(u.firstName, '')) like :term escape '\\' or lower(coalesce(u.lastName, '')) like :term escape '\\')");
        }
        if (filter == Filter.FROZEN) {
            where.append(" and u.frozenAt is not null");
        } else if (filter == Filter.UNCONFIRMED) {
            where.append(" and u.emailVerifiedAt is null");
        }
        String order = switch (sort) {
            case OLDEST -> " order by u.createdAt asc, u.id";
            case ACTIVE -> " order by u.lastActiveAt desc nulls last, u.createdAt desc, u.id";
            case EMAIL -> " order by lower(u.email) asc, u.id";
            case NEWEST -> " order by u.createdAt desc, u.id";
        };

        TypedQuery<User> query = em.createQuery("select u from User u" + where + order, User.class);
        TypedQuery<Long> count = em.createQuery("select count(u) from User u" + where, Long.class);
        if (term != null) {
            query.setParameter("term", term);
            count.setParameter("term", term);
        }
        List<User> found = query.setFirstResult(safePage * safeSize).setMaxResults(safeSize).getResultList();
        long total = count.getSingleResult();

        Counts counts = counts(found.stream().map(User::getId).toList());
        List<AdminUserSummary> items = found.stream().map(u -> summary(u, counts)).toList();
        return new PageResponse<>(items, safePage, safeSize, total, (int) Math.ceil(total / (double) safeSize));
    }

    /** One account in full, with its active sessions and the admin actions taken on it. */
    @Transactional(readOnly = true)
    public AdminUserDetail detail(UUID userId) {
        User user = find(userId);
        long sessions = em.createQuery("select count(t) from RefreshToken t where t.user.id = :id"
                        + " and t.revokedAt is null and t.expiresAt > :now", Long.class)
                .setParameter("id", userId).setParameter("now", clock.instant()).getSingleResult();
        List<AdminUserDetail.AuditEntry> history = auditEntries
                .findAllByTargetUserIdOrderByCreatedAtDesc(userId, PageRequest.of(0, 50)).getContent().stream()
                .map(e -> new AdminUserDetail.AuditEntry(e.getId(), e.getAdminEmail(), e.getAction(), e.getTargetEmail(),
                        e.getDetails(), e.getCreatedAt()))
                .toList();
        return new AdminUserDetail(summary(user, counts(List.of(userId))), sessions, history);
    }

    // ---------------------------------------------------------------- actions

    /** Suspends the account: cut off on the very next request, every session ended, user emailed. */
    @Transactional
    public AdminUserDetail freeze(User admin, UUID userId, String reason) {
        User user = targetOtherThan(admin, userId);
        if (user.isFrozen()) {
            throw new ConflictException("This account is already suspended.");
        }
        user.freeze(reason.trim(), clock.instant());
        frozenAccounts.markFrozen(userId);
        refreshTokens.revokeAll(userId);
        audit.record(admin, "FREEZE", user, reason.trim());
        events.publishEvent(new AccountNoticeRequested(user.getEmail(), AccountNotice.SUSPENDED));
        return detail(userId);
    }

    /** Lets the account back in (they log in again as normal). User emailed. */
    @Transactional
    public AdminUserDetail unfreeze(User admin, UUID userId) {
        User user = targetOtherThan(admin, userId);
        if (!user.isFrozen()) {
            throw new ConflictException("This account isn't suspended.");
        }
        user.unfreeze();
        frozenAccounts.markUnfrozen(userId);
        audit.record(admin, "UNFREEZE", user, null);
        events.publishEvent(new AccountNoticeRequested(user.getEmail(), AccountNotice.RESTORED));
        return detail(userId);
    }

    /**
     * The password stops working at once, every session ends, and they're emailed a link to choose
     * a new one. (Login tokens already handed out still work for at most 15 minutes, like after a
     * password change; freezing is the way to cut someone off instantly.)
     */
    @Transactional
    public AdminUserDetail forcePasswordReset(User admin, UUID userId) {
        User user = targetOtherThan(admin, userId);
        passwordReset.forceReset(user);
        audit.record(admin, "FORCE_PASSWORD_RESET", user, null);
        return detail(userId);
    }

    /** Ends every session (each device has to log in again within 15 minutes). */
    @Transactional
    public AdminUserDetail signOutEverywhere(User admin, UUID userId) {
        User user = targetOtherThan(admin, userId);
        int ended = refreshTokens.revokeAll(userId);
        audit.record(admin, "SIGN_OUT_EVERYWHERE", user, ended + " session(s) ended");
        return detail(userId);
    }

    /** Sends the "confirm your email" email again (only for unconfirmed accounts). */
    @Transactional
    public AdminUserDetail resendConfirmation(User admin, UUID userId) {
        User user = find(userId);
        if (user.isEmailVerified()) {
            throw new ConflictException("This email is already confirmed.");
        }
        emailVerification.sendVerificationEmail(user);
        audit.record(admin, "RESEND_CONFIRMATION", user, null);
        return detail(userId);
    }

    /**
     * Deletes the account and everything in it (rows and files), and emails them. The audit entry
     * keeps their email so the record still makes sense afterwards.
     */
    @Transactional
    public void delete(User admin, UUID userId) {
        User user = targetOtherThan(admin, userId);
        audit.record(admin, "DELETE_ACCOUNT", user, describe(user));
        events.publishEvent(new AccountNoticeRequested(user.getEmail(), AccountNotice.DELETED));
        frozenAccounts.markUnfrozen(userId); // nothing to remember about a deleted account
        accountDeletion.deleteAccountAsAdmin(user);
    }

    // ---------------------------------------------------------------- helpers

    private User find(UUID userId) {
        return users.findById(userId).orElseThrow(() -> new NotFoundException("User not found"));
    }

    /** The target account, which must not be the admin's own (so they can't lock themselves out). */
    private User targetOtherThan(User admin, UUID userId) {
        if (admin.getId().equals(userId)) {
            throw new BadRequestException("You can't do this to your own account from the admin pages.");
        }
        return find(userId);
    }

    /** "12 clothes, 3 outfits, ..." for the deletion's audit entry. */
    private String describe(User user) {
        Counts c = counts(List.of(user.getId()));
        UUID id = user.getId();
        return c.clothing.getOrDefault(id, 0L) + " clothes, " + c.outfits.getOrDefault(id, 0L) + " outfits, "
                + c.planned.getOrDefault(id, 0L) + " calendar entries, " + c.stylePhotos.getOrDefault(id, 0L)
                + " style photos";
    }

    /** Per-user counts for a page of users: ONE grouped query per kind, not one per user. */
    private record Counts(Map<UUID, Long> clothing, Map<UUID, Long> outfits, Map<UUID, Long> planned,
            Map<UUID, Long> stylePhotos, Map<UUID, Long> aiToday, Map<UUID, Long> aiTotal) {
    }

    private Counts counts(List<UUID> ids) {
        if (ids.isEmpty()) {
            return new Counts(Map.of(), Map.of(), Map.of(), Map.of(), Map.of(), Map.of());
        }
        Instant startOfToday = LocalDate.now(clock.withZone(ZoneOffset.UTC)).atStartOfDay(ZoneOffset.UTC).toInstant();
        return new Counts(
                grouped("select c.owner.id, count(c) from ClothingItem c where c.owner.id in :ids group by c.owner.id", ids, null),
                grouped("select o.owner.id, count(o) from Outfit o where o.owner.id in :ids group by o.owner.id", ids, null),
                grouped("select p.owner.id, count(p) from PlannedOutfit p where p.owner.id in :ids group by p.owner.id", ids, null),
                grouped("select s.owner.id, count(s) from StyleImage s where s.owner.id in :ids group by s.owner.id", ids, null),
                grouped("select a.user.id, count(a) from AiUsage a where a.user.id in :ids and a.createdAt >= :since"
                        + " group by a.user.id", ids, startOfToday),
                grouped("select a.user.id, count(a) from AiUsage a where a.user.id in :ids group by a.user.id", ids, null));
    }

    private Map<UUID, Long> grouped(String jpql, List<UUID> ids, Instant since) {
        var query = em.createQuery(jpql, Object[].class).setParameter("ids", ids);
        if (since != null) {
            query.setParameter("since", since);
        }
        Map<UUID, Long> result = new HashMap<>();
        for (Object[] row : query.getResultList()) {
            result.put((UUID) row[0], (Long) row[1]);
        }
        return result;
    }

    private AdminUserSummary summary(User u, Counts c) {
        UUID id = u.getId();
        return new AdminUserSummary(id, u.getEmail(), u.getUsername(), u.getFirstName(), u.getLastName(),
                u.isEmailVerified(), u.isProfileComplete(), adminAccess.isAdmin(u), u.isTotpEnabled(), u.isFrozen(),
                u.getFrozenAt(), u.getFrozenReason(), u.getTheme(), u.getCreatedAt(), u.getLastLoginAt(),
                u.getLastActiveAt(), c.clothing.getOrDefault(id, 0L), c.outfits.getOrDefault(id, 0L),
                c.planned.getOrDefault(id, 0L), c.stylePhotos.getOrDefault(id, 0L), c.aiToday.getOrDefault(id, 0L),
                c.aiTotal.getOrDefault(id, 0L));
    }
}
