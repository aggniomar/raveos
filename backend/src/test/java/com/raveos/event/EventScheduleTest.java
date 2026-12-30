package com.raveos.event;

import com.raveos.event.entity.Event;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

import static org.assertj.core.api.Assertions.assertThat;

class EventScheduleTest {

    private static Event event(String date, String start, String end) {
        return Event.builder()
                .date(LocalDate.parse(date))
                .startTime(start == null ? null : LocalTime.parse(start))
                .endTime(end == null ? null : LocalTime.parse(end))
                .build();
    }

    @ParameterizedTest(name = "{0} to {1} ends {2}")
    @CsvSource({
            "18:00, 23:00, 2027-03-12T23:00",
            "22:00, 05:00, 2027-03-13T05:00",
            "20:00, 00:00, 2027-03-13T00:00",
    })
    void anEndBeforeTheStartIsTheNextDay(String start, String end, LocalDateTime expected) {
        Event night = event("2027-03-12", start, end);

        assertThat(night.startsAt()).isEqualTo(LocalDate.parse("2027-03-12").atTime(LocalTime.parse(start)));
        assertThat(night.endsAt()).isEqualTo(expected);
    }

    @Test
    void anEventWithoutTimesTakesTheWholeDay() {
        Event day = event("2027-03-12", null, null);

        assertThat(day.startsAt()).isEqualTo("2027-03-12T00:00");
        assertThat(day.endsAt()).isEqualTo("2027-03-13T00:00");
    }

    @ParameterizedTest(name = "22:00-05:00 and {0} {1}-{2}: {3}")
    @CsvSource({
            "2027-03-13, 03:00, 06:00, true",
            "2027-03-13, 05:00, 08:00, false",
            "2027-03-13, 22:00, 05:00, false",
            "2027-03-12, 18:00, 22:00, false",
            "2027-03-12, 18:00, 22:30, true",
            "2027-03-11, 23:00, 22:30, true",
            "2027-03-11, 22:00, 05:00, false",
    })
    void overlapIsTheSameInBothDirections(String date, String start, String end, boolean overlaps) {
        Event night = event("2027-03-12", "22:00", "05:00");
        Event other = event(date, start, end);

        assertThat(night.overlaps(other)).isEqualTo(overlaps);
        assertThat(other.overlaps(night)).isEqualTo(overlaps);
    }

    @Test
    void anOldRecordWithoutADateNeverOverlaps() {
        Event night = event("2027-03-12", "22:00", "05:00");

        assertThat(night.overlaps(new Event())).isFalse();
        assertThat(new Event().overlaps(night)).isFalse();
    }
}
