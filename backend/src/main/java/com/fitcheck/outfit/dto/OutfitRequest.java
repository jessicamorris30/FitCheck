package com.fitcheck.outfit.dto;

import com.fitcheck.outfit.Outfit;
import com.fitcheck.outfit.OutfitCategory;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

/**
 * Body of {@code POST /api/outfits} and {@code PUT /api/outfits/{id}}: a name, optional notes, the
 * clothing item ids in the order they should appear, and optionally your categories for it.
 */
public record OutfitRequest(
        @NotBlank(message = "Name is required")
        @Size(max = 120, message = "Name is too long (max 120 characters)")
        String name,

        @Size(max = 1000, message = "Notes are too long (max 1000 characters)")
        String notes,

        @NotEmpty(message = "Add at least one item")
        @Size(max = Outfit.MAX_ITEMS, message = "An outfit can have at most 20 items")
        List<@NotNull(message = "Item id is missing") UUID> itemIds,

        /** What was asked when this outfit came from the AI stylist; null for hand-made outfits. */
        @Size(max = 1000, message = "AI prompt is too long")
        String aiPrompt,

        /**
         * Your own categories it belongs to (Phase 9.5). Null (left out) keeps the current ones when
         * editing, and means none for a new outfit; [] removes it from all of them.
         */
        @Size(max = OutfitCategory.MAX_PER_USER, message = "Too many categories")
        List<@NotNull(message = "Category id is missing") UUID> categoryIds) {

    /** For hand-made outfits (no AI prompt), categories unchanged. */
    public OutfitRequest(String name, String notes, List<UUID> itemIds) {
        this(name, notes, itemIds, null, null);
    }
}
