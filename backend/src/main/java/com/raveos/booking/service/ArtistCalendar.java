package com.raveos.booking.service;

import com.raveos.booking.entity.Booking;
import com.raveos.booking.entity.BookingStatus;
import com.raveos.booking.repository.BookingRepository;
import com.raveos.common.ApiException;
import com.raveos.event.entity.Event;
import com.raveos.event.entity.EventStatus;
import com.raveos.event.repository.EventRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Objects;

/** An artist cannot play two events at once, whether the booking or the event changes. */
@Component
public class ArtistCalendar {

    static final List<BookingStatus> ACTIVE = List.of(BookingStatus.PENDING, BookingStatus.CONFIRMED);

    private final BookingRepository bookings;
    private final EventRepository events;

    public ArtistCalendar(BookingRepository bookings, EventRepository events) {
        this.bookings = bookings;
        this.events = events;
    }

    /** For an event that moves or opens again: checks every artist booked on it. */
    public void refuseClashes(Event event) {
        bookings.findByEventId(event.getId()).stream()
                .filter(booking -> ACTIVE.contains(booking.getStatus()))
                .map(Booking::getArtistId)
                .filter(Objects::nonNull)
                .distinct()
                .forEach(artistId -> refuseClash(artistId, event));
    }

    public void refuseClash(String artistId, Event event) {
        if (event.getStatus() == EventStatus.CANCELLED) {
            return;
        }
        List<String> otherEvents = bookings.findByArtistIdAndStatusIn(artistId, ACTIVE).stream()
                .map(Booking::getEventId)
                .filter(id -> !event.getId().equals(id))
                .distinct()
                .toList();
        for (Event other : events.findAllById(otherEvents)) {
            if (other.getStatus() != EventStatus.CANCELLED && event.overlaps(other)) {
                throw new ApiException(HttpStatus.CONFLICT,
                        "This artist is already booked on \"" + other.getName()
                                + "\" at the same time and cannot be booked on two events at once");
            }
        }
    }
}
