package com.fitcheck.outfit;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fitcheck.auth.JwtService;
import com.fitcheck.clothing.ClothingCategory;
import com.fitcheck.clothing.ClothingItem;
import com.fitcheck.clothing.ClothingItemRepository;
import com.fitcheck.user.User;
import com.fitcheck.user.UserRepository;
import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

/** Your own outfit categories (Phase 9.5): /api/outfit-categories and categoryIds on outfits. */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class OutfitCategoryTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private UserRepository users;

    @Autowired
    private ClothingItemRepository clothing;

    @Autowired
    private JwtService jwt;

    @Autowired
    private EntityManager em;

    private User alice;
    private User bob;
    private ClothingItem tee;

    @BeforeEach
    void setUp() {
        alice = users.saveAndFlush(new User("alice-" + UUID.randomUUID() + "@example.com", "hash"));
        bob = users.saveAndFlush(new User("bob-" + UUID.randomUUID() + "@example.com", "hash"));
        tee = clothing.saveAndFlush(new ClothingItem(alice, "White tee", ClothingCategory.TOP, null, List.of(),
                "users/" + alice.getId() + "/" + UUID.randomUUID() + ".jpg"));
    }

    @Test
    void createsListsInOrderAndRefusesDuplicateNamesIgnoringCapitals() throws Exception {
        createCategory(alice, "  Date   night ").andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Date night"))
                .andExpect(jsonPath("$.outfitCount").value(0));
        createCategory(alice, "Work").andExpect(status().isCreated());
        createCategory(alice, "date NIGHT").andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("You already have a category called \"date NIGHT\""));
        // Someone else can have the same name.
        createCategory(bob, "Work").andExpect(status().isCreated());

        mvc.perform(get("/api/outfit-categories").header("Authorization", bearer(alice)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", contains("Date night", "Work")));
    }

    @Test
    void validatesTheName() throws Exception {
        createCategory(alice, "   ").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.name").value("Give the category a name"));
        createCategory(alice, "x".repeat(41)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.name").value("Keep it short (max 40 characters)"));
    }

    @Test
    void outfitsGetCategoriesAndEditingWithoutThemKeepsThem() throws Exception {
        String work = idOf(createCategory(alice, "Work"));
        String winter = idOf(createCategory(alice, "Winter"));

        String outfit = idOf(mvc.perform(post("/api/outfits").header("Authorization", bearer(alice))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Office\",\"itemIds\":[\"" + tee.getId() + "\"],\"categoryIds\":[\""
                                + winter + "\",\"" + work + "\"]}"))
                .andExpect(status().isCreated())
                // In the person's order (Work was made first), not the order sent.
                .andExpect(jsonPath("$.categories[*].name", contains("Work", "Winter"))));

        // An edit that leaves categoryIds out keeps them (older screens, the AI flow).
        putOutfit(outfit, "{\"name\":\"Office 2\",\"itemIds\":[\"" + tee.getId() + "\"]}")
                .andExpect(jsonPath("$.categories", hasSize(2)));
        // [] takes it out of all of them.
        putOutfit(outfit, "{\"name\":\"Office 2\",\"itemIds\":[\"" + tee.getId() + "\"],\"categoryIds\":[\"" + work + "\"]}")
                .andExpect(jsonPath("$.categories[*].name", contains("Work")));

        mvc.perform(get("/api/outfit-categories").header("Authorization", bearer(alice)))
                .andExpect(jsonPath("$[0].outfitCount").value(1))
                .andExpect(jsonPath("$[1].outfitCount").value(0));
    }

    @Test
    void cannotUseOrTouchSomeoneElsesCategory() throws Exception {
        String bobs = idOf(createCategory(bob, "Bob's"));

        mvc.perform(post("/api/outfits").header("Authorization", bearer(alice))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Sneaky\",\"itemIds\":[\"" + tee.getId() + "\"],\"categoryIds\":[\"" + bobs + "\"]}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("One or more categories aren't yours"));
        mvc.perform(patch("/api/outfit-categories/" + bobs).header("Authorization", bearer(alice))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Mine now\"}"))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/outfit-categories/" + bobs).header("Authorization", bearer(alice)))
                .andExpect(status().isNotFound());
    }

    @Test
    void renamesAndDeletingKeepsTheOutfits() throws Exception {
        String work = idOf(createCategory(alice, "Work"));
        createCategory(alice, "Gym");
        String outfit = idOf(mvc.perform(post("/api/outfits").header("Authorization", bearer(alice))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Office\",\"itemIds\":[\"" + tee.getId() + "\"],\"categoryIds\":[\"" + work + "\"]}")));

        mvc.perform(patch("/api/outfit-categories/" + work).header("Authorization", bearer(alice))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"gym\"}"))
                .andExpect(status().isConflict());
        mvc.perform(patch("/api/outfit-categories/" + work).header("Authorization", bearer(alice))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"WORK\"}"))
                .andExpect(status().isOk()) // just changing its capitals is fine
                .andExpect(jsonPath("$.name").value("WORK"))
                .andExpect(jsonPath("$.outfitCount").value(1));

        mvc.perform(delete("/api/outfit-categories/" + work).header("Authorization", bearer(alice)))
                .andExpect(status().isNoContent());
        em.flush();
        em.clear(); // read the outfit fresh from the database
        mvc.perform(get("/api/outfits/" + outfit).header("Authorization", bearer(alice)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categories", hasSize(0)));
    }

    @Test
    void browsersMayRenameFromTheApp() throws Exception {
        // The browser asks first ("preflight") before a PATCH from the app's address. PATCH was
        // missing from the allowed methods once, so renaming failed with 403 in the browser only.
        mvc.perform(options("/api/outfit-categories/" + UUID.randomUUID())
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "PATCH"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Methods", containsString("PATCH")));
    }

    private ResultActions createCategory(User user, String name) throws Exception {
        return mvc.perform(post("/api/outfit-categories").header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"" + name + "\"}"));
    }

    private ResultActions putOutfit(String id, String body) throws Exception {
        return mvc.perform(put("/api/outfits/" + id).header("Authorization", bearer(alice))
                .contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isOk());
    }

    private static String idOf(ResultActions result) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.id");
    }

    private String bearer(User user) {
        return "Bearer " + jwt.createAccessToken(user.getId(), user.getEmail());
    }
}
