package com.fitcheck.ai;

import com.fitcheck.config.AiProperties;
import com.fitcheck.stylist.StylistModels.Usage;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Records every Claude call with its tokens and an estimated cost (Phase 8.5), for the admin
 * dashboard. Never stops the feature itself: if writing the record fails, it's logged and the
 * user still gets their outfits / style notes.
 */
@Service
public class AiCallLog {

    private static final Logger log = LoggerFactory.getLogger(AiCallLog.class);
    private static final BigDecimal MILLION = BigDecimal.valueOf(1_000_000);

    private final AiCallRepository calls;
    private final AiProperties.Pricing pricing;

    public AiCallLog(AiCallRepository calls, AiProperties properties) {
        this.calls = calls;
        this.pricing = properties.pricing() != null ? properties.pricing() : new AiProperties.Pricing(0, 0, 0, 0);
    }

    /** Estimated US dollars for one call at the configured prices. */
    public BigDecimal estimateCost(Usage usage) {
        return per(usage.inputTokens(), pricing.inputPerMillion())
                .add(per(usage.outputTokens(), pricing.outputPerMillion()))
                .add(per(usage.cacheWriteTokens(), pricing.cacheWritePerMillion()))
                .add(per(usage.cacheReadTokens(), pricing.cacheReadPerMillion()))
                .setScale(6, RoundingMode.HALF_UP);
    }

    /**
     * Stores one call. Both callers (the stylist and the style-notes writer) call this OUTSIDE any
     * transaction, right after Claude answers, so it's saved on its own and a failure here is only
     * logged: the user still gets their outfits / notes.
     *
     * @param usage null (e.g. a test fake) = nothing to record
     */
    @Transactional
    public void record(UUID userId, AiCall.Kind kind, Usage usage) {
        if (usage == null) {
            return;
        }
        try {
            calls.saveAndFlush(new AiCall(userId, kind, usage.model(), usage.inputTokens(), usage.outputTokens(),
                    usage.cacheReadTokens(), usage.cacheWriteTokens(), estimateCost(usage)));
        } catch (RuntimeException e) {
            log.warn("Couldn't record an AI call for the cost overview: {}", e.getMessage());
        }
    }

    private static BigDecimal per(long tokens, double perMillion) {
        return BigDecimal.valueOf(tokens).multiply(BigDecimal.valueOf(perMillion)).divide(MILLION, 9, RoundingMode.HALF_UP);
    }
}
