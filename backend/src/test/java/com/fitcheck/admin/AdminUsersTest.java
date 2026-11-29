package com.fitcheck.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fitcheck.ai.AiUsage;
import com.fitcheck.ai.AiUsageRepository;
import com.fitcheck.auth.JwtService;
import com.fitcheck.auth.PasswordResetRequested;
import com.fitcheck.auth.RefreshTokenService;
import com.fitcheck.auth.VerificationEmailRequested;
import com.fitcheck.clothing.ClothingCategory;
import com.fitcheck.clothing.ClothingItem;
import com.fitcheck.clothing.ClothingItemRepository;
import com.fitcheck.email.AccountNoticeRequested;
import com.fitcheck.email.EmailSender.AccountNotice;
import com.fitcheck.user.User;
import com.fitcheck.user.UserRepository;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

/**
 * Phase 8.3: user management, as a real admin who has entered their 2-step code. Emails are
 * checked by recording the events that trigger them (they're sent only after a change is saved,
 * and these tests are rolled back).
 */
@SpringBootTest(properties = "fitcheck.admin.emails=boss@example.com")
@AutoConfigureMockMvc
@Transactional
@RecordApplicationEvents
class AdminUsersTest {

    private static final String PASSWORD = "long-enough-1";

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
    private RefreshTokenService refreshTokens;

    @Autowired
    private ClothingItemRepository clothing;

    @Autowired
    private AiUsageRepository aiUsage;

    @Autowired
    private AdminAuditRepository audit;

    @Autowired
    private ApplicationEvents events;

    private User boss;
    private Cookie pass;
    private User alice;

    @BeforeEach
    void setUp() {
        boss = account("boss@example.com", "boss", "Big", "Boss", true);
        // As if the admin had just entered their 2-step code.
        pass = new Cookie(AdminPassCookie.NAME, passCookie.issue(boss.getId()).getValue());
        alice = account("alice@example.com", "alice.w", "Alice", "Wonder", true);
    }

    private User account(String email, String username, String first, String last, boolean confirmed) {
        User user = new User(email, passwordEncoder.encode(PASSWORD));
        user.setProfile(username, first, last);
        if (confirmed) {
            user.markEmailVerified(Instant.now());
        }
        return users.saveAndFlush(user);
    }

    private ResultActions asAdmin(MockHttpServletRequestBuilder request) throws Exception {
        return mvc.perform(request.header("Authorization", "Bearer " + jwt.createAccessToken(boss.getId(), boss.getEmail()))
                .cookie(pass));
    }

    private ResultActions action(UUID userId, String what, String json) throws Exception {
        return asAdmin(post("/api/admin/users/" + userId + "/" + what)
                .contentType(MediaType.APPLICATION_JSON).content(json == null ? "{}" : json));
    }

    private ResultActions login(String email, String password) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"login\":\"" + email + "\",\"password\":\"" + password + "\"}"));
    }

    private List<AccountNotice> noticesTo(String email) {
        return events.stream(AccountNoticeRequested.class).filter(e -> e.email().equals(email))
                .map(AccountNoticeRequested::notice).toList();
    }

    // ---- the list ----

    @Test
    void theListShowsEverythingButSecretsWithCounts() throws Exception {
        clothing.saveAndFlush(new ClothingItem(alice, "Tee", ClothingCategory.TOP, null, List.of(), "users/" + alice.getId() + "/a.jpg"));
        clothing.saveAndFlush(new ClothingItem(alice, "Jeans", ClothingCategory.BOTTOM, null, List.of(), "users/" + alice.getId() + "/b.jpg"));
        aiUsage.saveAndFlush(new AiUsage(alice, Instant.now()));

        String body = asAdmin(get("/api/admin/users").param("q", "alice@"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].email").value("alice@example.com"))
                .andExpect(jsonPath("$.items[0].username").value("alice.w"))
                .andExpect(jsonPath("$.items[0].firstName").value("Alice"))
                .andExpect(jsonPath("$.items[0].emailVerified").value(true))
                .andExpect(jsonPath("$.items[0].frozen").value(false))
                .andExpect(jsonPath("$.items[0].admin").value(false))
                .andExpect(jsonPath("$.items[0].clothingItems").value(2))
                .andExpect(jsonPath("$.items[0].outfits").value(0))
                .andExpect(jsonPath("$.items[0].aiRequestsToday").value(1))
                .andExpect(jsonPath("$.items[0].aiRequestsTotal").value(1))
                .andReturn().getResponse().getContentAsString();

        // Never any secret: no password hash (BCrypt starts "$2"), no 2-step secret or codes.
        assertThat(body).doesNotContain("password").doesNotContain("$2a$").doesNotContain("$2b$")
                .doesNotContain("totpSecret").doesNotContain("recovery");
    }

    @Test
    void searchFilterSortAndPages() throws Exception {
        account("zed@example.com", "zz.top", "Zed", "Unconfirmed", false);
        User frozen = account("cold@example.com", "ice", "Cold", "Case", true);
        frozen.freeze("spam", Instant.now());
        users.saveAndFlush(frozen);

        asAdmin(get("/api/admin/users").param("q", "WONDER")).andExpect(jsonPath("$.items[0].email").value("alice@example.com"));
        asAdmin(get("/api/admin/users").param("q", "zz.t")).andExpect(jsonPath("$.items[0].username").value("zz.top"));
        asAdmin(get("/api/admin/users").param("filter", "frozen"))
                .andExpect(jsonPath("$.items[*].email").value(org.hamcrest.Matchers.everyItem(org.hamcrest.Matchers.is("cold@example.com"))))
                .andExpect(jsonPath("$.items[0].frozenReason").value("spam"));
        asAdmin(get("/api/admin/users").param("filter", "unconfirmed").param("q", "@example.com"))
                .andExpect(jsonPath("$.items[*].email").value(org.hamcrest.Matchers.hasItem("zed@example.com")))
                .andExpect(jsonPath("$.items[*].email").value(org.hamcrest.Matchers.not(org.hamcrest.Matchers.hasItem("alice@example.com"))));
        asAdmin(get("/api/admin/users").param("q", "@example.com").param("sort", "email").param("size", "2"))
                .andExpect(jsonPath("$.items", hasSize(2)))
                .andExpect(jsonPath("$.size").value(2))
                .andExpect(jsonPath("$.totalPages").value(org.hamcrest.Matchers.greaterThanOrEqualTo(2)));
        // A "%" in the search is taken literally, not as "anything".
        asAdmin(get("/api/admin/users").param("q", "%")).andExpect(jsonPath("$.items", hasSize(0)));
        asAdmin(get("/api/admin/users").param("sort", "shoesize"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Unknown sort: shoesize"));
    }

    @Test
    void userManagementNeedsTheTwoStepCodeToo() throws Exception {
        mvc.perform(get("/api/admin/users").header("Authorization", "Bearer " + jwt.createAccessToken(boss.getId(), boss.getEmail())))
                .andExpect(status().isForbidden());
    }

    @Test
    void oneUsersPageShowsSessionsAndHistory() throws Exception {
        refreshTokens.issue(alice);
        refreshTokens.issue(alice);

        asAdmin(get("/api/admin/users/" + alice.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value("alice@example.com"))
                .andExpect(jsonPath("$.activeSessions").value(2))
                .andExpect(jsonPath("$.history", hasSize(0)));
        asAdmin(get("/api/admin/users/" + UUID.randomUUID())).andExpect(status().isNotFound());
    }

    // ---- freeze / unfreeze ----

    @Test
    void freezingNeedsAReasonAndYourPasswordThenCutsThemOffAndEmailsThem() throws Exception {
        String alicesToken = "Bearer " + jwt.createAccessToken(alice.getId(), alice.getEmail());
        refreshTokens.issue(alice);

        action(alice.getId(), "freeze", "{\"reason\":\"Spam\",\"password\":\"wrong\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.password").value("Incorrect password"));
        action(alice.getId(), "freeze", "{\"reason\":\" \",\"password\":\"" + PASSWORD + "\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.reason").exists());
        assertThat(users.findById(alice.getId()).orElseThrow().isFrozen()).isFalse();

        action(alice.getId(), "freeze", "{\"reason\":\"Spam uploads\",\"password\":\"" + PASSWORD + "\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.frozen").value(true))
                .andExpect(jsonPath("$.user.frozenReason").value("Spam uploads"))
                .andExpect(jsonPath("$.activeSessions").value(0))
                .andExpect(jsonPath("$.history[0].action").value("FREEZE"))
                .andExpect(jsonPath("$.history[0].details").value("Spam uploads"))
                .andExpect(jsonPath("$.history[0].adminEmail").value("boss@example.com"));

        mvc.perform(get("/api/clothing").header("Authorization", alicesToken)).andExpect(status().isUnauthorized());
        login("alice@example.com", PASSWORD).andExpect(status().isForbidden());
        assertThat(noticesTo("alice@example.com")).containsExactly(AccountNotice.SUSPENDED);
        action(alice.getId(), "freeze", "{\"reason\":\"Again\",\"password\":\"" + PASSWORD + "\"}")
                .andExpect(status().isConflict());
    }

    @Test
    void unfreezingLetsThemBackInAndEmailsThem() throws Exception {
        action(alice.getId(), "freeze", "{\"reason\":\"Checking\",\"password\":\"" + PASSWORD + "\"}");

        action(alice.getId(), "unfreeze", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.frozen").value(false))
                .andExpect(jsonPath("$.history[0].action").value("UNFREEZE"));

        login("alice@example.com", PASSWORD).andExpect(status().isOk());
        assertThat(noticesTo("alice@example.com")).containsExactly(AccountNotice.SUSPENDED, AccountNotice.RESTORED);
    }

    @Test
    void noActionWorksOnYourOwnAccount() throws Exception {
        String json = "{\"reason\":\"Oops\",\"password\":\"" + PASSWORD + "\"}";
        for (String what : new String[] {"freeze", "force-password-reset", "sign-out"}) {
            action(boss.getId(), what, json)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value("You can't do this to your own account from the admin pages."));
        }
        asAdmin(delete("/api/admin/users/" + boss.getId()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isBadRequest());
        assertThat(users.findById(boss.getId())).isPresent();
    }

    // ---- force password reset ----

    @Test
    void aForcedResetStopsTheOldPasswordAndEmailsAWorkingLink() throws Exception {
        refreshTokens.issue(alice);

        action(alice.getId(), "force-password-reset", "{\"password\":\"" + PASSWORD + "\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activeSessions").value(0))
                .andExpect(jsonPath("$.history[0].action").value("FORCE_PASSWORD_RESET"));

        login("alice@example.com", PASSWORD).andExpect(status().isUnauthorized()); // old password: gone
        PasswordResetRequested email = events.stream(PasswordResetRequested.class).findFirst().orElseThrow();
        assertThat(email.email()).isEqualTo("alice@example.com");
        assertThat(email.byAdmin()).isTrue(); // the "the FitCheck team reset your password" wording

        // The link in the email works.
        String token = email.resetUrl().substring(email.resetUrl().indexOf("token=") + 6);
        mvc.perform(post("/api/auth/reset-password").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + token + "\",\"newPassword\":\"brand-new-pass-1\"}"))
                .andExpect(status().isNoContent());
        login("alice@example.com", "brand-new-pass-1").andExpect(status().isOk());
    }

    // ---- sign out, resend confirmation ----

    @Test
    void signOutEverywhereEndsEverySession() throws Exception {
        refreshTokens.issue(alice);
        refreshTokens.issue(alice);

        action(alice.getId(), "sign-out", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activeSessions").value(0))
                .andExpect(jsonPath("$.history[0].details").value("2 session(s) ended"));
    }

    @Test
    void resendConfirmationOnlyForUnconfirmedEmails() throws Exception {
        User zed = account("zed@example.com", "zed", "Zed", "Z", false);

        action(zed.getId(), "resend-confirmation", null).andExpect(status().isOk());
        assertThat(events.stream(VerificationEmailRequested.class).map(VerificationEmailRequested::email))
                .containsExactly("zed@example.com");
        action(alice.getId(), "resend-confirmation", null).andExpect(status().isConflict());
    }

    // ---- delete ----

    @Test
    void deletingNeedsYourPasswordAndKeepsARecord() throws Exception {
        asAdmin(delete("/api/admin/users/" + alice.getId()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"wrong\"}"))
                .andExpect(status().isBadRequest());
        assertThat(users.findById(alice.getId())).isPresent();

        asAdmin(delete("/api/admin/users/" + alice.getId()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isNoContent());

        assertThat(users.findById(alice.getId())).isEmpty();
        assertThat(noticesTo("alice@example.com")).containsExactly(AccountNotice.DELETED);
        AdminAuditEntry record = audit.findAllByTargetUserIdOrderByCreatedAtDesc(alice.getId(), PageRequest.of(0, 1))
                .getContent().getFirst();
        assertThat(record.getAction()).isEqualTo("DELETE_ACCOUNT");
        assertThat(record.getTargetEmail()).isEqualTo("alice@example.com"); // still readable afterwards
        assertThat(record.getDetails()).isEqualTo("0 clothes, 0 outfits, 0 calendar entries, 0 style photos");
    }
}
