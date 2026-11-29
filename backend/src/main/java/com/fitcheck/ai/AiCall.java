package com.fitcheck.ai;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;

/** One Claude API call and what it cost (V12 ai_calls), for the admin cost overview. */
@Entity
@Table(name = "ai_calls")
public class AiCall {

    public enum Kind { SUGGESTION, STYLE_NOTES }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    /** Null once the account is deleted (the spend still counts). */
    @Column(name = "user_id")
    private UUID userId;

    @Column(nullable = false, length = 20)
    @jakarta.persistence.Enumerated(jakarta.persistence.EnumType.STRING)
    private Kind kind;

    @Column(nullable = false, length = 80)
    private String model;

    @Column(name = "input_tokens", nullable = false)
    private long inputTokens;

    @Column(name = "output_tokens", nullable = false)
    private long outputTokens;

    @Column(name = "cache_read_tokens", nullable = false)
    private long cacheReadTokens;

    @Column(name = "cache_write_tokens", nullable = false)
    private long cacheWriteTokens;

    @Column(name = "cost_usd", nullable = false, precision = 12, scale = 6)
    private BigDecimal costUsd;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected AiCall() {
        // for JPA
    }

    public AiCall(UUID userId, Kind kind, String model, long inputTokens, long outputTokens, long cacheReadTokens,
            long cacheWriteTokens, BigDecimal costUsd) {
        this.userId = userId;
        this.kind = kind;
        this.model = model;
        this.inputTokens = inputTokens;
        this.outputTokens = outputTokens;
        this.cacheReadTokens = cacheReadTokens;
        this.cacheWriteTokens = cacheWriteTokens;
        this.costUsd = costUsd;
    }

    public UUID getUserId() {
        return userId;
    }

    public Kind getKind() {
        return kind;
    }

    public BigDecimal getCostUsd() {
        return costUsd;
    }

    public long getInputTokens() {
        return inputTokens;
    }

    public long getOutputTokens() {
        return outputTokens;
    }
}
