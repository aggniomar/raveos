package com.raveos.common;

import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;

import static org.springframework.data.mongodb.core.query.Criteria.where;
import static org.springframework.data.mongodb.core.query.Query.query;

/**
 * Limits how often one person can do something. The count is in the database, so it survives a
 * restart and is shared by every copy of the application.
 */
@Component
public class RateLimiter {

    private final MongoTemplate mongo;
    private final Clock clock;

    public RateLimiter(MongoTemplate mongo, Clock clock) {
        this.mongo = mongo;
        this.clock = clock;
    }

    /** Counts one more attempt, and refuses it when the limit of this period is passed. */
    public void check(String action, String who, int limit, Duration period) {
        RateLimit current = mongo.findAndModify(
                query(where("_id").is(id(action, who, period))),
                new Update().inc("count", 1).setOnInsert("expiresAt", periodStart(period).plus(period)),
                FindAndModifyOptions.options().upsert(true).returnNew(true),
                RateLimit.class);
        if (current != null && current.count() > limit) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Too many attempts. Please try again later.");
        }
    }

    public void forget(String action, String who, Duration period) {
        mongo.remove(query(where("_id").is(id(action, who, period))), RateLimit.class);
    }

    private Instant periodStart(Duration period) {
        long length = period.toMillis();
        return Instant.ofEpochMilli(clock.millis() / length * length);
    }

    /** Only a fingerprint is saved: never the email or the network address. */
    private String id(String action, String who, Duration period) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256")
                    .digest((action + "|" + who).getBytes(StandardCharsets.UTF_8));
            return action + ":" + periodStart(period).getEpochSecond() + ":" + HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
