package com.raveos.event.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "events")
public class Event {

    @Id
    private String id;

    private String name;
    private String description;
    private String location;
    private LocalDate date;
    private LocalTime startTime;
    private LocalTime endTime;
    private EventStatus status;
    private Integer capacity;
    private Integer expectedAttendance;
    private Integer actualAttendance;
    private String theme;
    private String artistName;
    private String rules;
    private List<String> imageUrls;
    private List<EventEquipmentNeed> equipment;
    private BigDecimal earlyBirdPrice;
    private BigDecimal standardPrice;
    private BigDecimal vipPrice;
    private Instant createdAt;
    private Instant updatedAt;

    /** The moment the event starts. Without a time, the event takes the whole day. */
    public LocalDateTime startsAt() {
        return startTime == null ? date.atStartOfDay() : date.atTime(startTime);
    }

    /** The moment the event ends. An end that is not after the start is on the next day. */
    public LocalDateTime endsAt() {
        if (startTime == null || endTime == null) {
            return date.plusDays(1).atStartOfDay();
        }
        LocalDateTime end = date.atTime(endTime);
        return endTime.isAfter(startTime) ? end : end.plusDays(1);
    }

    public boolean overlaps(Event other) {
        return date != null && other.date != null
                && startsAt().isBefore(other.endsAt()) && other.startsAt().isBefore(endsAt());
    }

    public boolean hasEnded(LocalDateTime now) {
        return date != null && !endsAt().isAfter(now);
    }
}
