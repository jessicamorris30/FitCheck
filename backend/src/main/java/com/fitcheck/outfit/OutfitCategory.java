package com.fitcheck.outfit;

import com.fitcheck.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;

/**
 * One of a person's own outfit categories (Phase 9.5), e.g. "Work" or "Date night".
 * Maps to {@code outfit_categories}; which outfits are in it lives in {@code outfit_category_links}
 * (see {@link Outfit#getCategories()}).
 */
@Entity
@Table(name = "outfit_categories")
public class OutfitCategory {

    public static final int MAX_NAME = 40;
    /** Plenty for chips on one screen, and keeps the list sane. */
    public static final int MAX_PER_USER = 50;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, updatable = false)
    private User owner;

    @Column(nullable = false, length = MAX_NAME)
    private String name;

    @Column(nullable = false)
    private int position;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected OutfitCategory() {
    }

    public OutfitCategory(User owner, String name, int position) {
        this.owner = owner;
        this.name = name;
        this.position = position;
    }

    public void rename(String name) {
        this.name = name;
    }

    public UUID getId() {
        return id;
    }

    public User getOwner() {
        return owner;
    }

    public String getName() {
        return name;
    }

    public int getPosition() {
        return position;
    }
}
