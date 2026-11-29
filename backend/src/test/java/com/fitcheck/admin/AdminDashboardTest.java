package com.fitcheck.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fitcheck.ai.AiCall;
import com.fitcheck.ai.AiCallLog;
import com.fitcheck.ai.AiCallRepository;
import com.fitcheck.auth.JwtService;
import com.fitcheck.style.StyleDescriber;
import com.fitcheck.style.UserStyle;
import com.fitcheck.style.UserStyleRepository;
import com.fitcheck.stylist.FakeStylistClient;
import com.fitcheck.stylist.StylistClient;
import com.fitcheck.stylist.StylistModels.Usage;
import com.fitcheck.user.User;
import com.fitcheck.user.UserRepository;
import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.servlet.http.Cookie;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

/**
 * Phase 8.5: the cost estimate per Claude call, recording calls, the dashboard and the audit log.
 * The local database already holds other data, so counts are checked as "what changed".
 */
@SpringBootTest(properties = "fitcheck.admin.emails=boss@example.com")
@AutoConfigureMockMvc
@Transactional
class AdminDashboardTest {

    @TestConfiguration
    static class FakeClaude {
        @Bean
        @Primary
        StylistClient fakeStylistClient() {
            return new FakeStylistClient();
        }
    }

    @Autowired
    private MockMvc mvc;

    @Autowired
    private UserRepository users;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwt;

    @Autowired
    private AdminPassCookie passCookie;

    @Autowired
    private AiCallLog aiCallLog;

    @Autowired
    private AiCallRepository aiCalls;

    @Autowired
    private UserStyleRepository styles;

    @Autowired
    private StyleDescriber describer;

    @Autowired
    private AdminAudit audit;

    @PersistenceContext
    private EntityManager em;

    private User boss;

    @BeforeEach
    void setUp() {
        boss = account("boss@example.com");
    }

    private User account(String email) {
        User user = new User(email, passwordEncoder.encode("long-enough-1"));
        user.markEmailVerified(Instant.now());
        return users.saveAndFlush(user);
    }

    private ResultActions asAdmin(String path) throws Exception {
        return mvc.perform(get(path)
                .header("Authorization", "Bearer " + jwt.createAccessToken(boss.getId(), boss.getEmail()))
                .cookie(new Cookie(AdminPassCookie.NAME, passCookie.issue(boss.getId()).getValue())));
    }

    private String dashboardJson() throws Exception {
        return asAdmin("/api/admin/dashboard").andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
    }

    // ---- the cost estimate ----

    @Test
    void costUsesTheConfiguredPricePerKindOfToken() {
        // $4 input, $20 output, $5 cache write, $0.20 cache read, per million tokens (claude-opus-5-5).
        assertThat(aiCallLog.estimateCost(new Usage("m", 1_000_000, 0, 0, 0))).isEqualByComparingTo("4.00");
        assertThat(aiCallLog.estimateCost(new Usage("m", 0, 1_000_000, 0, 0))).isEqualByComparingTo("20.00");
        assertThat(aiCallLog.estimateCost(new Usage("m", 0, 0, 1_000_000, 0))).isEqualByComparingTo("0.20");
        assertThat(aiCallLog.estimateCost(new Usage("m", 0, 0, 0, 1_000_000))).isEqualByComparingTo("5.00");
        // A typical cached stylist request: 27 new + 2,138 cached input, 290 output ≈ 0.69 cents.
        assertThat(aiCallLog.estimateCost(new Usage("m", 27, 290, 2_138, 0))).isEqualByComparingTo("0.006336");
    }

    @Test
    void writingStyleNotesRecordsTheCall() {
        long before = aiCalls.count();
        UserStyle style = new UserStyle(boss.getId());
        style.changeNote("Minimal");
        style.markChanged();
        styles.saveAndFlush(style);

        describer.describeIfStale(boss.getId());

        List<AiCall> recorded = aiCalls.findAll();
        assertThat(recorded).hasSize((int) before + 1);
        AiCall call = recorded.stream().filter(c -> boss.getId().equals(c.getUserId())).findFirst().orElseThrow();
        assertThat(call.getKind()).isEqualTo(AiCall.Kind.STYLE_NOTES);
        assertThat(call.getInputTokens()).isEqualTo(1000); // what the fake Claude reported
        assertThat(call.getCostUsd()).isEqualByComparingTo("0.008"); // 1000 × $4/M + 200 × $20/M
    }

    // ---- the dashboard ----

    @Test
    void theDashboardCountsUsersAndAiSpend() throws Exception {
        String before = dashboardJson();
        User alice = account("alice-dash@example.com");
        User unconfirmed = users.saveAndFlush(new User("new-dash@example.com", "hash"));
        unconfirmed.freeze("test", Instant.now());
        alice.recordLogin(Instant.now());
        users.saveAndFlush(alice);
        aiCalls.saveAndFlush(new AiCall(alice.getId(), AiCall.Kind.SUGGESTION, "claude-opus-5-5", 27, 290, 2138, 0,
                new BigDecimal("0.006336")));
        aiCalls.saveAndFlush(new AiCall(alice.getId(), AiCall.Kind.STYLE_NOTES, "claude-opus-5-5", 1400, 300, 0, 0,
                new BigDecimal("0.011600")));
        em.flush();

        String after = dashboardJson();
        assertThat(delta(before, after, "$.users.total")).isEqualTo(2);
        assertThat(delta(before, after, "$.users.unconfirmed")).isEqualTo(1);
        assertThat(delta(before, after, "$.users.frozen")).isEqualTo(1);
        assertThat(delta(before, after, "$.users.activeLast24Hours")).isEqualTo(1);
        assertThat(delta(before, after, "$.ai.requestsToday")).isEqualTo(1);
        assertThat(delta(before, after, "$.ai.styleNotesLast30Days")).isEqualTo(1);
        assertThat(new BigDecimal(JsonPath.read(after, "$.ai.costLast30Days").toString())
                .subtract(new BigDecimal(JsonPath.read(before, "$.ai.costLast30Days").toString())))
                .isEqualByComparingTo("0.017936");

        List<Object> days = JsonPath.read(after, "$.aiByDay");
        assertThat(days).hasSize(30); // every day, zeros included
        assertThat(JsonPath.<String>read(after, "$.aiByDay[29].date")).isEqualTo(java.time.LocalDate.now(java.time.ZoneOffset.UTC).toString());
        assertThat(JsonPath.<List<String>>read(after, "$.topAiUsers[*].email")).contains("alice-dash@example.com");
        assertThat(JsonPath.<Integer>read(after, "$.system.databaseSizeBytes")).isNotNull();
        assertThat(JsonPath.<String>read(after, "$.ai.model")).isNotBlank();
    }

    @Test
    void theDashboardAndAuditLogNeedAdminWithTheCode() throws Exception {
        User regular = account("regular-dash@example.com");
        mvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + jwt.createAccessToken(regular.getId(), regular.getEmail())))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/admin/audit")
                        .header("Authorization", "Bearer " + jwt.createAccessToken(boss.getId(), boss.getEmail())))
                .andExpect(status().isForbidden()); // admin, but no 2-step pass
    }

    // ---- the audit log ----

    @Test
    void theAuditLogListsActionsNewestFirst() throws Exception {
        User target = account("target-dash@example.com");
        audit.record(boss, "FIRST_TEST_ACTION", target, "one");
        em.flush();
        Thread.sleep(5); // distinct timestamps
        audit.record(boss, "SECOND_TEST_ACTION", target, "two");
        em.flush();

        asAdmin("/api/admin/audit?size=2")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].action").value("SECOND_TEST_ACTION"))
                .andExpect(jsonPath("$.items[1].action").value("FIRST_TEST_ACTION"))
                .andExpect(jsonPath("$.items[0].targetEmail").value("target-dash@example.com"))
                .andExpect(jsonPath("$.items[0].adminEmail").value("boss@example.com"));
    }

    private static long delta(String before, String after, String path) {
        return ((Number) JsonPath.read(after, path)).longValue() - ((Number) JsonPath.read(before, path)).longValue();
    }
}
