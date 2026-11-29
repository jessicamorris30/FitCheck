package com.fitcheck.admin;

import com.fitcheck.admin.dto.AdminUserDetail;
import com.fitcheck.admin.dto.Dashboard;
import com.fitcheck.admin.dto.PageResponse;
import com.fitcheck.config.AiProperties;
import com.fitcheck.stylist.StylistClient;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.lang.management.ManagementFactory;
import java.math.BigDecimal;
import java.sql.Date;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The admin dashboard and audit log (Phase 8.5). Read-only: a handful of counting queries. */
@Service
public class AdminDashboardService {

    static final int DAYS = 30;
    static final int TOP_USERS = 5;

    @PersistenceContext
    private EntityManager em;

    private final AdminAuditRepository audit;
    private final AiProperties aiProperties;
    private final StylistClient stylist;
    private final Clock clock;

    public AdminDashboardService(AdminAuditRepository audit, AiProperties aiProperties, StylistClient stylist,
            Clock clock) {
        this.audit = audit;
        this.aiProperties = aiProperties;
        this.stylist = stylist;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public Dashboard dashboard() {
        Instant now = clock.instant();
        LocalDate today = LocalDate.now(clock.withZone(ZoneOffset.UTC));
        Instant since30 = today.minusDays(DAYS - 1).atStartOfDay(ZoneOffset.UTC).toInstant();

        Dashboard.Users users = new Dashboard.Users(
                count("select count(u) from User u", Map.of()),
                count("select count(u) from User u where u.emailVerifiedAt is not null", Map.of()),
                count("select count(u) from User u where u.emailVerifiedAt is null", Map.of()),
                count("select count(u) from User u where u.frozenAt is not null", Map.of()),
                count("select count(u) from User u where u.createdAt >= :t", Map.of("t", now.minus(Duration.ofDays(7)))),
                count("select count(u) from User u where u.createdAt >= :t", Map.of("t", now.minus(Duration.ofDays(30)))),
                count("select count(u) from User u where u.lastActiveAt >= :t", Map.of("t", now.minus(Duration.ofHours(24)))),
                count("select count(u) from User u where u.lastActiveAt >= :t", Map.of("t", now.minus(Duration.ofDays(7)))),
                count("select count(u) from User u where u.lastActiveAt >= :t", Map.of("t", now.minus(Duration.ofDays(30)))));

        Dashboard.Content content = new Dashboard.Content(
                count("select count(c) from ClothingItem c", Map.of()),
                count("select count(o) from Outfit o", Map.of()),
                count("select count(p) from PlannedOutfit p", Map.of()),
                count("select count(s) from StyleImage s", Map.of()),
                count("select count(s) from UserStyle s where s.note is not null or exists "
                        + "(select 1 from StyleImage i where i.owner.id = s.userId)", Map.of()));

        List<Dashboard.AiDay> days = aiByDay(today, since30);
        long requests30 = days.stream().mapToLong(Dashboard.AiDay::suggestions).sum();
        long styleNotes30 = days.stream().mapToLong(Dashboard.AiDay::styleNotes).sum();
        BigDecimal cost30 = days.stream().map(Dashboard.AiDay::costUsd).reduce(BigDecimal.ZERO, BigDecimal::add);
        Dashboard.AiDay todayRow = days.getLast();
        Dashboard.Ai ai = new Dashboard.Ai(aiProperties.model(), stylist.isConfigured(),
                todayRow.suggestions(), todayRow.costUsd(), requests30, styleNotes30, cost30,
                sum("select coalesce(sum(c.costUsd), 0) from AiCall c", Map.of()));

        long dbSize = ((Number) em.createNativeQuery("select pg_database_size(current_database())").getSingleResult())
                .longValue();
        Dashboard.SystemInfo system = new Dashboard.SystemInfo(
                Instant.ofEpochMilli(ManagementFactory.getRuntimeMXBean().getStartTime()), dbSize,
                System.getProperty("java.version"));

        return new Dashboard(users, content, ai, days, topAiUsers(since30), system);
    }

    /** The admin audit log, newest first. */
    @Transactional(readOnly = true)
    public PageResponse<AdminUserDetail.AuditEntry> auditLog(int page, int size) {
        int safeSize = Math.clamp(size, 1, 100);
        var result = audit.findAllByOrderByCreatedAtDesc(PageRequest.of(Math.max(0, page), safeSize));
        List<AdminUserDetail.AuditEntry> items = result.getContent().stream()
                .map(e -> new AdminUserDetail.AuditEntry(e.getId(), e.getAdminEmail(), e.getAction(), e.getTargetEmail(),
                        e.getDetails(), e.getCreatedAt()))
                .toList();
        return new PageResponse<>(items, result.getNumber(), safeSize, result.getTotalElements(), result.getTotalPages());
    }

    // ---- helpers ----

    /** Every one of the last 30 UTC days, oldest first, zeros where nothing happened. */
    private List<Dashboard.AiDay> aiByDay(LocalDate today, Instant since) {
        @SuppressWarnings("unchecked")
        List<Object[]> rows = em.createNativeQuery("""
                select cast(created_at at time zone 'UTC' as date) as day,
                       sum(case when kind = 'SUGGESTION' then 1 else 0 end),
                       sum(case when kind = 'STYLE_NOTES' then 1 else 0 end),
                       sum(input_tokens + cache_read_tokens + cache_write_tokens), sum(output_tokens), sum(cost_usd)
                from ai_calls where created_at >= :since group by day""")
                .setParameter("since", since).getResultList();
        Map<LocalDate, Object[]> byDay = new HashMap<>();
        for (Object[] row : rows) {
            LocalDate day = row[0] instanceof Date d ? d.toLocalDate() : (LocalDate) row[0];
            byDay.put(day, row);
        }
        List<Dashboard.AiDay> days = new ArrayList<>();
        for (int i = DAYS - 1; i >= 0; i--) {
            LocalDate day = today.minusDays(i);
            Object[] r = byDay.get(day);
            days.add(r == null
                    ? new Dashboard.AiDay(day, 0, 0, 0, 0, BigDecimal.ZERO)
                    : new Dashboard.AiDay(day, num(r[1]), num(r[2]), num(r[3]), num(r[4]), decimal(r[5])));
        }
        return days;
    }

    private List<Dashboard.TopAiUser> topAiUsers(Instant since) {
        @SuppressWarnings("unchecked")
        List<Object[]> rows = em.createNativeQuery("""
                select c.user_id, u.email, u.username, count(*), sum(c.cost_usd) as cost
                from ai_calls c left join users u on u.id = c.user_id
                where c.created_at >= :since
                group by c.user_id, u.email, u.username
                order by cost desc limit :top""")
                .setParameter("since", since).setParameter("top", TOP_USERS).getResultList();
        return rows.stream().map(r -> new Dashboard.TopAiUser((UUID) r[0], (String) r[1], (String) r[2], num(r[3]),
                decimal(r[4]))).toList();
    }

    private long count(String jpql, Map<String, Object> params) {
        var query = em.createQuery(jpql, Long.class);
        params.forEach(query::setParameter);
        return query.getSingleResult();
    }

    private BigDecimal sum(String jpql, Map<String, Object> params) {
        var query = em.createQuery(jpql, BigDecimal.class);
        params.forEach(query::setParameter);
        BigDecimal value = query.getSingleResult();
        return value == null ? BigDecimal.ZERO : value;
    }

    private static long num(Object value) {
        return value == null ? 0 : ((Number) value).longValue();
    }

    private static BigDecimal decimal(Object value) {
        return value == null ? BigDecimal.ZERO : new BigDecimal(value.toString());
    }
}
