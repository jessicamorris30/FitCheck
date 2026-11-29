-- One row per Claude API call (Phase 8.5), for the admin cost overview: which model answered,
-- the tokens the API reported, and the estimated cost at the prices configured at that moment.
-- Separate from ai_usage (the daily-limit counter), so style notes never use up stylist requests.
CREATE TABLE ai_calls (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Kept when the account is deleted (as "deleted user"), so past spend still adds up.
    user_id            UUID REFERENCES users (id) ON DELETE SET NULL,
    -- SUGGESTION (the stylist) or STYLE_NOTES (describing a user's style).
    kind               VARCHAR(20)    NOT NULL,
    model              VARCHAR(80)    NOT NULL,
    input_tokens       BIGINT         NOT NULL,
    output_tokens      BIGINT         NOT NULL,
    cache_read_tokens  BIGINT         NOT NULL,
    cache_write_tokens BIGINT         NOT NULL,
    cost_usd           NUMERIC(12, 6) NOT NULL,
    created_at         TIMESTAMPTZ    NOT NULL DEFAULT now()
);
CREATE INDEX ix_ai_calls_created ON ai_calls (created_at);
CREATE INDEX ix_ai_calls_user ON ai_calls (user_id, created_at);
