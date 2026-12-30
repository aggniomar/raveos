package com.raveos.event.dto;

import com.raveos.event.entity.Event;
import com.raveos.event.entity.EventStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/** What anyone on the internet may read about an event. */
public record PublicEventResponse(
        String id,
        String name,
        String description,
        String location,
        LocalDate date,
        LocalTime startTime,
        LocalTime endTime,
        EventStatus status,
        String theme,
        String artistName,
        String rules,
        List<String> imageUrls,
        BigDecimal earlyBirdPrice,
        BigDecimal standardPrice,
        BigDecimal vipPrice,
        boolean soldOut
) {
    public static PublicEventResponse from(Event event, long seatsTaken) {
        return new PublicEventResponse(
                event.getId(),
                event.getName(),
                event.getDescription(),
                event.getLocation(),
                event.getDate(),
                event.getStartTime(),
                event.getEndTime(),
                event.getStatus(),
                event.getTheme(),
                event.getArtistName(),
                event.getRules(),
                event.getImageUrls(),
                event.getEarlyBirdPrice(),
                event.getStandardPrice(),
                event.getVipPrice(),
                event.getCapacity() != null && seatsTaken >= event.getCapacity()
        );
    }
}
