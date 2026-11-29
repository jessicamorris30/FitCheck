package com.fitcheck.outfit.dto;

import com.fitcheck.outfit.OutfitCategory;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.UUID;

/** Request and response shapes for outfit categories (Phase 9.5). */
public final class OutfitCategoryDtos {

    private OutfitCategoryDtos() {
    }

    /** Body of POST /api/outfit-categories and PATCH /api/outfit-categories/{id}. */
    public record CategoryRequest(
            @NotBlank(message = "Give the category a name")
            @Size(max = OutfitCategory.MAX_NAME, message = "Keep it short (max 40 characters)")
            String name) {
    }

    /** A category in the list, with how many outfits are in it. */
    public record CategoryResponse(UUID id, String name, long outfitCount) {
    }

    /** A category as part of an outfit. */
    public record CategoryRef(UUID id, String name) {

        public static CategoryRef from(OutfitCategory c) {
            return new CategoryRef(c.getId(), c.getName());
        }
    }
}
