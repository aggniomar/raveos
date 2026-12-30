package com.raveos.common;

import org.springframework.boot.validation.autoconfigure.ValidationConfigurationCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

/** The club's clock. "Today" and "now" always mean the time in Morocco, wherever the server is. */
@Configuration
public class ClubTime {

    private static final ZoneId MOROCCO = ZoneId.of("Africa/Casablanca");
    private static final Instant AFTER_THE_CHANGE = Instant.parse("2027-07-01T12:00:00Z");

    @Bean
    public Clock clubClock() {
        return Clock.system(correct(MOROCCO));
    }

    /**
     * Morocco has been on GMT all year since 20 September 2026. A Java released before that
     * change still adds one hour, so its rule is replaced by GMT.
     */
    static ZoneId correct(ZoneId zone) {
        boolean upToDate = zone.getRules().getOffset(AFTER_THE_CHANGE).equals(ZoneOffset.UTC);
        return upToDate ? zone : ZoneOffset.UTC;
    }

    /** Checks such as "today or later" on forms use the same clock. */
    @Bean
    ValidationConfigurationCustomizer validationClock(Clock clock) {
        return configuration -> configuration.clockProvider(() -> clock);
    }
}
