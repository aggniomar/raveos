package com.raveos.booking.service;

import com.raveos.activity.service.ActivityService;
import com.raveos.artist.dto.ArtistResponse;
import com.raveos.artist.service.ArtistService;
import com.raveos.booking.dto.BookingRequest;
import com.raveos.booking.dto.BookingResponse;
import com.raveos.booking.entity.Booking;
import com.raveos.booking.entity.BookingStatus;
import com.raveos.booking.repository.BookingRepository;
import com.raveos.common.ApiException;
import com.raveos.event.entity.Event;
import com.raveos.event.entity.EventStatus;
import com.raveos.event.service.EventService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
public class BookingService {

    private static final List<BookingStatus> ACTIVE_BOOKINGS = List.of(
            BookingStatus.PENDING,
            BookingStatus.CONFIRMED
    );

    private final BookingRepository bookingRepository;
    private final EventService eventService;
    private final ArtistService artistService;
    private final ActivityService activityService;

    public BookingService(
            BookingRepository bookingRepository,
            EventService eventService,
            ArtistService artistService,
            ActivityService activityService
    ) {
        this.bookingRepository = bookingRepository;
        this.eventService = eventService;
        this.artistService = artistService;
        this.activityService = activityService;
    }

    public List<BookingResponse> findAll(BookingStatus status, String eventId) {
        List<Booking> bookings;
        if (status != null && eventId != null && !eventId.isBlank()) {
            bookings = bookingRepository.findByEventIdAndStatus(eventId, status);
        } else if (status != null) {
            bookings = bookingRepository.findByStatus(status);
        } else if (eventId != null && !eventId.isBlank()) {
            bookings = bookingRepository.findByEventId(eventId);
        } else {
            bookings = bookingRepository.findAll();
        }
        return bookings.stream().map(this::toResponse).toList();
    }

    public BookingResponse findById(String id) {
        return toResponse(getById(id));
    }

    public BookingResponse create(BookingRequest request) {
        Event event = eventService.getById(request.eventId());
        ArtistResponse artist = resolveArtist(request.artistId());
        assertArtistAvailable(request.artistId(), event, request.status(), null);
        Instant now = Instant.now();
        Booking booking = Booking.builder()
                .eventId(event.getId())
                .artistId(artist == null ? null : artist.id())
                .bookingDate(request.bookingDate())
                .status(request.status())
                .amount(request.amount())
                .notes(emptyToNull(request.notes()))
                .createdAt(now)
                .updatedAt(now)
                .build();
        Booking saved = bookingRepository.save(booking);
        activityService.record("BOOKING", "CREATED", "Created booking for event \"" + event.getName() + "\"");
        return BookingResponse.from(saved, eventService.findById(event.getId()), artist);
    }

    public BookingResponse update(String id, BookingRequest request) {
        Booking booking = getById(id);
        Event event = eventService.getById(request.eventId());
        ArtistResponse artist = resolveArtist(request.artistId());
        assertArtistAvailable(request.artistId(), event, request.status(), id);
        booking.setEventId(event.getId());
        booking.setArtistId(artist == null ? null : artist.id());
        booking.setBookingDate(request.bookingDate());
        booking.setStatus(request.status());
        booking.setAmount(request.amount());
        booking.setNotes(emptyToNull(request.notes()));
        booking.setUpdatedAt(Instant.now());
        Booking saved = bookingRepository.save(booking);
        activityService.record("BOOKING", "UPDATED", "Updated booking for event \"" + event.getName() + "\"");
        return BookingResponse.from(saved, eventService.findById(event.getId()), artist);
    }

    public BookingResponse cancel(String id) {
        Booking booking = getById(id);
        booking.setStatus(BookingStatus.CANCELLED);
        booking.setUpdatedAt(Instant.now());
        Booking saved = bookingRepository.save(booking);
        activityService.record("BOOKING", "CANCELLED", "Cancelled a booking");
        return toResponse(saved);
    }

    public void delete(String id) {
        Booking booking = getById(id);
        bookingRepository.delete(booking);
        activityService.record("BOOKING", "DELETED", "Deleted a booking");
    }

    private void assertArtistAvailable(String artistId, Event event, BookingStatus status, String bookingIdToExclude) {
        if (artistId == null || artistId.isBlank() || !ACTIVE_BOOKINGS.contains(status)) {
            return;
        }
        if (event.getStatus() == EventStatus.CANCELLED) {
            return;
        }
        List<Booking> existing = bookingRepository.findByArtistIdAndStatusIn(artistId, ACTIVE_BOOKINGS);
        for (Booking other : existing) {
            if (bookingIdToExclude != null && bookingIdToExclude.equals(other.getId())) {
                continue;
            }
            if (event.getId().equals(other.getEventId())) {
                continue;
            }
            Event otherEvent;
            try {
                otherEvent = eventService.getById(other.getEventId());
            } catch (ApiException ignored) {
                continue;
            }
            if (otherEvent.getStatus() == EventStatus.CANCELLED) {
                continue;
            }
            if (overlaps(event, otherEvent)) {
                throw new ApiException(
                        HttpStatus.CONFLICT,
                        "This artist is already booked on \"" + otherEvent.getName()
                                + "\" at the same time and cannot be booked on two events at once"
                );
            }
        }
    }

    private boolean overlaps(Event first, Event second) {
        if (first.getDate() == null || second.getDate() == null || !first.getDate().equals(second.getDate())) {
            return false;
        }
        if (first.getStartTime() == null || first.getEndTime() == null
                || second.getStartTime() == null || second.getEndTime() == null) {
            return true;
        }
        return first.getStartTime().isBefore(second.getEndTime())
                && second.getStartTime().isBefore(first.getEndTime());
    }

    private Booking getById(String id) {
        return bookingRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Booking not found"));
    }

    private BookingResponse toResponse(Booking booking) {
        com.raveos.event.dto.EventResponse event = null;
        ArtistResponse artist = null;
        try {
            event = eventService.findById(booking.getEventId());
        } catch (ApiException ignored) {
            // Event may have been removed; keep the booking record visible.
        }
        if (booking.getArtistId() != null) {
            try {
                artist = artistService.findById(booking.getArtistId());
            } catch (ApiException ignored) {
                // Artist may have been removed.
            }
        }
        return BookingResponse.from(booking, event, artist);
    }

    private ArtistResponse resolveArtist(String artistId) {
        if (artistId == null || artistId.isBlank()) {
            return null;
        }
        return artistService.findById(artistId);
    }

    private String emptyToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
