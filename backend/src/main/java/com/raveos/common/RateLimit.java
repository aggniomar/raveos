package com.raveos.common;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

/** How many times something happened in one period. MongoDB deletes it after the period. */
@Document(collection = "rate_limits")
record RateLimit(@Id String id, int count, @Indexed(expireAfter = "0s") Instant expiresAt) {
}
