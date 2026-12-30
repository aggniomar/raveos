package com.raveos.common;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;

class ClubTimeTest {

    private static final Instant NOON_UTC = Instant.parse("2026-12-30T12:00:00Z");

    @Test
    void theClubClockShowsTheRealTimeInMorocco() {
        ZoneId zone = new ClubTime().clubClock().getZone();

        assertThat(LocalDateTime.ofInstant(NOON_UTC, zone)).isEqualTo("2026-12-30T12:00");
        assertThat(LocalDateTime.ofInstant(Instant.parse("2027-07-01T12:00:00Z"), zone)).isEqualTo("2027-07-01T12:00");
    }

    @Test
    void anOldJavaThatStillAddsOneHourIsCorrected() {
        assertThat(ClubTime.correct(ZoneOffset.ofHours(1))).isEqualTo(ZoneOffset.UTC);
    }

    @Test
    void anUpToDateJavaIsLeftAlone() {
        ZoneId alwaysGmt = ZoneId.of("Africa/Abidjan");

        assertThat(ClubTime.correct(alwaysGmt)).isEqualTo(alwaysGmt);
    }
}
