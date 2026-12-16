package com.raveos.booking.dto;

import com.raveos.artist.dto.ArtistResponse;
import com.raveos.booking.entity.Booking;
import com.raveos.booking.entity.BookingStatus;
import com.raveos.event.dto.EventResponse;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record BookingResponse(
        String id,
        String eventId,
        String artistId,
        LocalDate bookingDate,
        BookingStatus status,
        BigDecimal amount,
        String notes,
        Instant createdAt,
        Instant updatedAt,
        EventResponse event,
        ArtistResponse artist
) {
    public static BookingResponse from(Booking booking, EventResponse event, ArtistResponse artist) {
        return new BookingResponse(
                booking.getId(),
                booking.getEventId(),
                booking.getArtistId(),
                booking.getBookingDate(),
                booking.getStatus(),
                booking.getAmount(),
                booking.getNotes(),
                booking.getCreatedAt(),
                booking.getUpdatedAt(),
                event,
                artist
        );
    }
}
