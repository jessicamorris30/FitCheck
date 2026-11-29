package com.fitcheck.outfit;

import com.fitcheck.common.exception.BadRequestException;
import com.fitcheck.common.exception.ConflictException;
import com.fitcheck.common.exception.NotFoundException;
import com.fitcheck.outfit.dto.OutfitCategoryDtos.CategoryResponse;
import com.fitcheck.user.UserRepository;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * A person's own outfit categories (Phase 9.5): list, create, rename, delete. Names are unique per
 * person ignoring capitals and extra spaces ("date  night" = "Date night").
 */
@Service
public class OutfitCategoryService {

    private final OutfitCategoryRepository categories;
    private final UserRepository users;
    private final OutfitRepository outfits;

    public OutfitCategoryService(OutfitCategoryRepository categories, UserRepository users, OutfitRepository outfits) {
        this.categories = categories;
        this.users = users;
        this.outfits = outfits;
    }

    /** The owner's categories in order, each with its number of outfits. */
    @Transactional(readOnly = true)
    public List<CategoryResponse> list(UUID ownerId) {
        Map<UUID, Long> counts = new HashMap<>();
        for (Object[] row : categories.countOutfits(ownerId)) {
            counts.put((UUID) row[0], ((Number) row[1]).longValue());
        }
        return categories.findAllByOwner_IdOrderByPositionAscNameAsc(ownerId).stream()
                .map(c -> new CategoryResponse(c.getId(), c.getName(), counts.getOrDefault(c.getId(), 0L)))
                .toList();
    }

    /**
     * @throws ConflictException   if the name is taken
     * @throws BadRequestException at the limit of {@value OutfitCategory#MAX_PER_USER}
     */
    @Transactional
    public CategoryResponse create(UUID ownerId, String rawName) {
        String name = clean(rawName);
        if (categories.countByOwner_Id(ownerId) >= OutfitCategory.MAX_PER_USER) {
            throw new BadRequestException("You can have up to " + OutfitCategory.MAX_PER_USER + " categories");
        }
        requireFree(ownerId, name, null);
        OutfitCategory saved = categories.saveAndFlush(
                new OutfitCategory(users.getReferenceById(ownerId), name, categories.maxPosition(ownerId) + 1));
        return new CategoryResponse(saved.getId(), saved.getName(), 0);
    }

    /** @throws NotFoundException if it isn't this owner's; ConflictException if the name is taken */
    @Transactional
    public CategoryResponse rename(UUID ownerId, UUID categoryId, String rawName) {
        OutfitCategory category = findOwned(ownerId, categoryId);
        String name = clean(rawName);
        requireFree(ownerId, name, categoryId);
        category.rename(name);
        categories.flush();
        long count = categories.countOutfits(ownerId).stream()
                .filter(row -> categoryId.equals(row[0])).mapToLong(row -> ((Number) row[1]).longValue()).sum();
        return new CategoryResponse(category.getId(), category.getName(), count);
    }

    /**
     * Deletes the category; its outfits stay. They're taken out of it first through the outfits
     * themselves (the side that owns the links), so no loaded outfit keeps pointing at it.
     */
    @Transactional
    public void delete(UUID ownerId, UUID categoryId) {
        OutfitCategory category = findOwned(ownerId, categoryId);
        outfits.findAllByCategories_Id(categoryId).forEach(o -> o.removeCategory(category));
        categories.delete(category);
    }

    /**
     * The owner's categories with these ids (for saving an outfit). Unknown or someone else's ids
     * are refused without saying which, like clothing items.
     */
    @Transactional(readOnly = true)
    public Set<OutfitCategory> loadOwned(UUID ownerId, List<UUID> ids) {
        Set<UUID> unique = new LinkedHashSet<>(ids);
        List<OutfitCategory> found = categories.findAllByIdInAndOwner_Id(unique, ownerId);
        if (found.size() != unique.size()) {
            throw new BadRequestException("One or more categories aren't yours");
        }
        return new LinkedHashSet<>(found);
    }

    private OutfitCategory findOwned(UUID ownerId, UUID categoryId) {
        return categories.findByIdAndOwner_Id(categoryId, ownerId)
                .orElseThrow(() -> new NotFoundException("Category not found"));
    }

    private void requireFree(UUID ownerId, String name, UUID exceptId) {
        if (categories.nameTaken(ownerId, name, exceptId)) {
            throw new ConflictException("You already have a category called \"" + name + "\"");
        }
    }

    /** Trims and collapses inner spaces: "  Date   night " → "Date night". */
    static String clean(String name) {
        return name.trim().replaceAll("\\s+", " ");
    }
}
