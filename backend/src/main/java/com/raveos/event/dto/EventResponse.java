package com.raveos.event.dto;

import com.raveos.event.entity.Event;
import com.raveos.event.entity.EventStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public record EventResponse(
        String id,
        String name,
        String description,
        String location,
        LocalDate date,
        LocalTime startTime,
        LocalTime endTime,
        EventStatus status,
        Integer capacity,
        Integer expectedAttendance,
        Integer actualAttendance,
        Integer enrolled,
        String theme,
        String artistName,
        String rules,
        List<String> imageUrls,
        List<EventEquipmentItem> equipment,
        BigDecimal earlyBirdPrice,
        BigDecimal standardPrice,
        BigDecimal vipPrice,
        Instant createdAt,
        Instant updatedAt
) {
    public static EventResponse from(Event event) {
        return from(event, event.getActualAttendance());
    }

    public static EventResponse from(Event event, Integer enrolled) {
        int attendance = event.getActualAttendance() == null ? 0 : event.getActualAttendance();
        int ticketed = enrolled == null ? 0 : enrolled;
        return new EventResponse(
                event.getId(),
                event.getName(),
                event.getDescription(),
                event.getLocation(),
                event.getDate(),
                event.getStartTime(),
                event.getEndTime(),
                event.getStatus(),
                event.getCapacity(),
                event.getExpectedAttendance(),
                event.getActualAttendance(),
                Math.max(attendance, ticketed),
                event.getTheme(),
                event.getArtistName(),
                event.getRules(),
                event.getImageUrls(),
                toEquipment(event),
                event.getEarlyBirdPrice(),
                event.getStandardPrice(),
                event.getVipPrice(),
                event.getCreatedAt(),
                event.getUpdatedAt()
        );
    }

    private static List<EventEquipmentItem> toEquipment(Event event) {
        if (event.getEquipment() == null || event.getEquipment().isEmpty()) {
            return List.of();
        }
        return event.getEquipment().stream()
                .filter(item -> item != null && item.getEquipmentId() != null)
                .map(item -> new EventEquipmentItem(
                        item.getEquipmentId(),
                        item.getName(),
                        item.getQuantity() == null ? 0 : item.getQuantity()
                ))
                .toList();
    }
}
