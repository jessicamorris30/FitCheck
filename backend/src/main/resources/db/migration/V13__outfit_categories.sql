-- Phase 9.5: each person's own outfit categories ("Work", "Date night", "Vacay"...).
-- An outfit can be in several categories; deleting a category leaves its outfits alone.

CREATE TABLE outfit_categories (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name       VARCHAR(40) NOT NULL,
    -- Shown in this order (creation order for now).
    position   INT         NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- One "Work" per person, whatever the capitals ("work" and "Work" are the same category).
CREATE UNIQUE INDEX ux_outfit_categories_user_name ON outfit_categories (user_id, lower(name));

CREATE TABLE outfit_category_links (
    outfit_id   UUID NOT NULL REFERENCES outfits (id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES outfit_categories (id) ON DELETE CASCADE,
    PRIMARY KEY (outfit_id, category_id)
);
-- "Which outfits are in this category?" (counts, filtering).
CREATE INDEX ix_outfit_category_links_category ON outfit_category_links (category_id);
