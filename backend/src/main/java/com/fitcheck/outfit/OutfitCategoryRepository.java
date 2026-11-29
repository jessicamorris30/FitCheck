package com.fitcheck.outfit;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/** Database access for {@link OutfitCategory}. Every lookup takes the owner's id. */
public interface OutfitCategoryRepository extends JpaRepository<OutfitCategory, UUID> {

    List<OutfitCategory> findAllByOwner_IdOrderByPositionAscNameAsc(UUID ownerId);

    Optional<OutfitCategory> findByIdAndOwner_Id(UUID id, UUID ownerId);

    List<OutfitCategory> findAllByIdInAndOwner_Id(Collection<UUID> ids, UUID ownerId);

    long countByOwner_Id(UUID ownerId);

    /** Is the name taken (ignoring capitals), not counting the category being renamed? */
    @Query("""
            select count(c) > 0 from OutfitCategory c
            where c.owner.id = :ownerId and lower(c.name) = lower(:name) and (:exceptId is null or c.id <> :exceptId)
            """)
    boolean nameTaken(UUID ownerId, String name, UUID exceptId);

    @Query("select coalesce(max(c.position), -1) from OutfitCategory c where c.owner.id = :ownerId")
    int maxPosition(UUID ownerId);

    /** How many outfits are in each of the owner's categories: [categoryId, count] rows. */
    @Query(value = """
            select l.category_id, count(*) from outfit_category_links l
            join outfit_categories c on c.id = l.category_id
            where c.user_id = :ownerId group by l.category_id
            """, nativeQuery = true)
    List<Object[]> countOutfits(UUID ownerId);
}
