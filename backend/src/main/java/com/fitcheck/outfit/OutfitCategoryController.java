package com.fitcheck.outfit;

import com.fitcheck.auth.AuthenticatedUser;
import com.fitcheck.outfit.dto.OutfitCategoryDtos.CategoryRequest;
import com.fitcheck.outfit.dto.OutfitCategoryDtos.CategoryResponse;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Your own outfit categories under /api/outfit-categories (Phase 9.5). All require login. */
@RestController
@RequestMapping("/api/outfit-categories")
public class OutfitCategoryController {

    private final OutfitCategoryService service;

    public OutfitCategoryController(OutfitCategoryService service) {
        this.service = service;
    }

    /** GET → your categories in order, each with {@code outfitCount}. */
    @GetMapping
    public List<CategoryResponse> list(@AuthenticationPrincipal AuthenticatedUser me) {
        return service.list(me.id());
    }

    /** POST {"name"} → 201 + the category. 409 if you already have one by that name. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CategoryResponse create(@AuthenticationPrincipal AuthenticatedUser me, @Valid @RequestBody CategoryRequest request) {
        return service.create(me.id(), request.name());
    }

    /** PATCH /{id} {"name"} → the renamed category. 404 not yours, 409 name taken. */
    @PatchMapping("/{id}")
    public CategoryResponse rename(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID id,
            @Valid @RequestBody CategoryRequest request) {
        return service.rename(me.id(), id, request.name());
    }

    /** DELETE /{id} → 204. Outfits in it are kept. */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID id) {
        service.delete(me.id(), id);
    }
}
