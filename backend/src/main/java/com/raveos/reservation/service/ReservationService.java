package com.raveos.reservation.service;

import com.raveos.activity.service.ActivityService;
import com.raveos.common.ApiException;
import com.raveos.common.PageResponse;
import com.raveos.common.PhoneNumber;
import com.raveos.common.RateLimiter;
import com.raveos.common.TextSearch;
import com.raveos.common.WhatsApp;
import com.raveos.event.entity.Event;
import com.raveos.event.entity.EventStatus;
import com.raveos.event.service.EventService;
import com.raveos.reservation.dto.AdmitRequest;
import com.raveos.reservation.dto.ReservationReceipt;
import com.raveos.reservation.dto.ReservationRequest;
import com.raveos.reservation.dto.ReservationResponse;
import com.raveos.ticket.entity.Ticket;
import com.raveos.ticket.entity.TicketStatus;
import com.raveos.ticket.entity.TicketType;
import com.raveos.ticket.service.SeatService;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import static org.springframework.data.mongodb.core.query.Criteria.where;
import static org.springframework.data.mongodb.core.query.Query.query;

/**
 * Reservations are tickets with a reference. Every change of status is one database operation that
 * checks the old status, so seats are taken and freed once only.
 */
@Service
public class ReservationService {

    private static final Duration HOLD = Duration.ofHours(24);
    // Without 0, O, 1, I and L, which look alike.
    private static final String LETTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

    private final MongoTemplate mongo;
    private final EventService events;
    private final SeatService seats;
    private final RateLimiter limits;
    private final WhatsApp whatsApp;
    private final ActivityService activity;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    /**
     * Two clicks on the same button wait for each other, so the second gets the answer of the first
     * and not "no seats left". The database alone already prevents two reservations.
     */
    private final Object[] turns = IntStream.range(0, 64).mapToObj(i -> new Object()).toArray();

    public ReservationService(MongoTemplate mongo, EventService events, SeatService seats, RateLimiter limits,
                              WhatsApp whatsApp, ActivityService activity, Clock clock) {
        this.mongo = mongo;
        this.events = events;
        this.seats = seats;
        this.limits = limits;
        this.whatsApp = whatsApp;
        this.activity = activity;
        this.clock = clock;
    }

    // The visitor

    public ReservationReceipt reserve(ReservationRequest request, String address, String userId) {
        TicketType type = TicketType.from(request.ticketType());
        // One line only, or the name could add lines to the message.
        String name = request.name().trim().replaceAll("[\\s\\p{Cntrl}]+", " ");
        String phone = PhoneNumber.from(request.phone());
        Ticket wanted = Ticket.builder()
                .userId(userId)
                .eventId(request.eventId())
                .customerName(name)
                .customerPhone(phone)
                .ticketType(type.name())
                .quantity(request.quantity())
                .requestKey(request.requestKey())
                .status(TicketStatus.PENDING)
                .build();
        synchronized (turn(request.requestKey())) {
            Ticket already = alreadySaved(wanted);
            return receipt(already != null ? already : place(wanted, type, address));
        }
    }

    private Ticket place(Ticket wanted, TicketType type, String address) {
        limits.check("reservation", address, 20, Duration.ofHours(1));
        Event event = events.getById(wanted.getEventId());
        refuseIfClosed(event);
        BigDecimal price = event.priceOf(type);
        if (price == null) {
            throw new ApiException(HttpStatus.CONFLICT, "This ticket type is not on sale");
        }
        limits.check("reservation-phone", wanted.getCustomerPhone(), 5, Duration.ofDays(1));

        Instant now = clock.instant();
        Instant end = event.endsAt().atZone(clock.getZone()).toInstant();
        Instant holdEnd = now.plus(HOLD);
        wanted.setUnitPrice(price);
        wanted.setPrice(price.multiply(BigDecimal.valueOf(wanted.getQuantity())));
        wanted.setCreatedAt(now);
        wanted.setExpiresAt(end.isBefore(holdEnd) ? end : holdEnd);

        try {
            seats.reserve(event.getId(), wanted.getQuantity());
        } catch (ApiException ex) {
            // The usual message gives the number of tickets sold: that is for the team only.
            throw ex.getStatus() == HttpStatus.CONFLICT
                    ? new ApiException(HttpStatus.CONFLICT, "There are not enough seats left") : ex;
        }
        Ticket saved = null;
        try {
            saved = saveWithReference(wanted);
        } finally {
            if (saved == null) {
                seats.release(event.getId(), wanted.getQuantity());
            }
        }
        if (saved == null) {
            // Another copy of the application has just saved the same click.
            return alreadySaved(wanted);
        }
        refuseIfEventWasCancelled(saved);
        return saved;
    }

    /** Null when this request is already saved. */
    private Ticket saveWithReference(Ticket ticket) {
        for (int attempt = 0; attempt < 5; attempt++) {
            ticket.setReference("RC-" + random.ints(6, 0, LETTERS.length())
                    .mapToObj(i -> String.valueOf(LETTERS.charAt(i))).collect(Collectors.joining()));
            try {
                return mongo.insert(ticket);
            } catch (DuplicateKeyException ex) {
                if (byRequestKey(ticket.getRequestKey()) != null) {
                    return null;
                }
                // The reference is taken: try another one.
            }
        }
        throw new IllegalStateException("No free reference found");
    }

    private Ticket byRequestKey(String key) {
        return mongo.findOne(query(where("requestKey").is(key)), Ticket.class);
    }

    private Ticket alreadySaved(Ticket wanted) {
        Ticket saved = byRequestKey(wanted.getRequestKey());
        if (saved != null && !(saved.getEventId().equals(wanted.getEventId())
                && saved.getTicketType().equals(wanted.getTicketType())
                && saved.getQuantity() == wanted.getQuantity()
                && saved.getCustomerPhone().equals(wanted.getCustomerPhone())
                && saved.getCustomerName().equals(wanted.getCustomerName()))) {
            throw new ApiException(HttpStatus.CONFLICT, "This reservation was already sent with other details");
        }
        return saved;
    }

    private ReservationReceipt receipt(Ticket ticket) {
        Event event = events.getById(ticket.getEventId());
        return ReservationReceipt.from(ticket, event, whatsApp.link(ReservationMessage.of(ticket, event)));
    }

    // The team

    public PageResponse<ReservationResponse> find(String eventId, TicketStatus status, String text, int page, int size) {
        seats.releaseExpired();
        PageRequest pageable = PageResponse.newestFirst(page, size);
        Query query = query(where("reference").exists(true));
        if (eventId != null && !eventId.isBlank()) {
            query.addCriteria(where("eventId").is(eventId));
        }
        if (status != null) {
            query.addCriteria(where("status").is(status));
        }
        if (text != null && !text.isBlank()) {
            Pattern pattern = TextSearch.containing(text);
            List<Criteria> places = new ArrayList<>(List.of(
                    where("reference").regex(pattern), where("customerName").regex(pattern)));
            // "06 12 34" also finds +2126 12 34.
            String digits = text.replaceAll("[\\s().+-]", "").replaceFirst("^0+", "");
            if (digits.matches("\\d{3,}")) {
                places.add(where("customerPhone").regex(digits));
            }
            query.addCriteria(new Criteria().orOperator(places));
        }
        long total = mongo.count(query, Ticket.class);
        List<Ticket> found = mongo.find(query.with(pageable), Ticket.class);
        Map<String, Event> byId = events.byIds(found.stream().map(Ticket::getEventId).distinct().toList());
        return PageResponse.from(new PageImpl<>(found, pageable, total),
                ticket -> ReservationResponse.from(ticket, byId.get(ticket.getEventId())));
    }

    /** An expired reservation can still be confirmed, but only if its seats are free. */
    public ReservationResponse confirm(String id) {
        synchronized (turn(id)) {
            seats.releaseExpired();
            Ticket ticket = getById(id);
            if (ticket.getStatus() == TicketStatus.VALID) {
                return response(ticket);
            }
            if (ticket.getStatus() != TicketStatus.PENDING && ticket.getStatus() != TicketStatus.EXPIRED) {
                throw changed(ticket);
            }
            refuseIfClosed(events.getById(ticket.getEventId()));
            boolean late = ticket.getStatus() == TicketStatus.EXPIRED;
            if (late) {
                seats.reserve(ticket.getEventId(), ticket.getQuantity());
            }
            Ticket confirmed = null;
            try {
                confirmed = change(where("status").is(ticket.getStatus()), id,
                        new Update().set("status", TicketStatus.VALID).unset("expiresAt"));
            } finally {
                if (confirmed == null && late) {
                    seats.release(ticket.getEventId(), ticket.getQuantity());
                }
            }
            if (confirmed == null) {
                throw changed(getById(id));
            }
            refuseIfEventWasCancelled(confirmed);
            activity.record("TICKET", "CONFIRMED", "Confirmed reservation " + confirmed.getReference());
            return response(confirmed);
        }
    }

    public ReservationResponse cancel(String id) {
        seats.releaseExpired();
        Ticket cancelled = free(id);
        if (cancelled == null) {
            Ticket ticket = getById(id);
            if (ticket.getStatus() == TicketStatus.CANCELLED) {
                return response(ticket);
            }
            throw changed(ticket);
        }
        activity.record("TICKET", "CANCELLED", "Cancelled reservation " + cancelled.getReference());
        return response(cancelled);
    }

    public ReservationResponse admit(String id, AdmitRequest request) {
        Ticket ticket = getById(id);
        int inside = request.alreadyAdmitted() + request.people();
        if (ticket.getStatus() == TicketStatus.VALID && ticket.getAdmitted() == request.alreadyAdmitted()
                && inside > ticket.getQuantity()) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Only " + (ticket.getQuantity() - ticket.getAdmitted()) + " more can come in with this reservation");
        }
        Update change = new Update().set("admitted", inside);
        if (inside == ticket.getQuantity()) {
            change.set("status", TicketStatus.USED);
        }
        Ticket admitted = change(where("status").is(TicketStatus.VALID).and("admitted").is(request.alreadyAdmitted()),
                id, change);
        if (admitted == null) {
            throw changed(getById(id));
        }
        activity.record("TICKET", "ADMITTED",
                "Let in " + request.people() + " with reservation " + admitted.getReference());
        return response(admitted);
    }

    // Shared

    private Object turn(String key) {
        return turns[Math.floorMod(key.hashCode(), turns.length)];
    }

    /** Changes the reservation only if it still matches. Null if it does not. */
    private Ticket change(Criteria still, String id, Update update) {
        return mongo.findAndModify(query(still.and("id").is(id).and("reference").exists(true)), update,
                FindAndModifyOptions.options().returnNew(true), Ticket.class);
    }

    /** Cancels and frees the seats. Null if it was not possible. */
    private Ticket free(String id) {
        Ticket cancelled = change(where("status").in(TicketStatus.PENDING, TicketStatus.VALID).and("admitted").is(0),
                id, new Update().set("status", TicketStatus.CANCELLED));
        if (cancelled != null) {
            seats.release(cancelled.getEventId(), cancelled.getQuantity());
        }
        return cancelled;
    }

    private void refuseIfClosed(Event event) {
        if (event.getStatus() != EventStatus.PLANNED && event.getStatus() != EventStatus.CONFIRMED) {
            throw new ApiException(HttpStatus.CONFLICT, "This event is not open for reservations");
        }
        if (event.hasEnded(LocalDateTime.now(clock))) {
            throw new ApiException(HttpStatus.CONFLICT, "This event is over");
        }
    }

    /** The event can be cancelled between taking the seats and saving: its cancellation missed this one. */
    private void refuseIfEventWasCancelled(Ticket ticket) {
        if (events.getById(ticket.getEventId()).getStatus() == EventStatus.CANCELLED) {
            free(ticket.getId());
            throw new ApiException(HttpStatus.CONFLICT, "This event has just been cancelled");
        }
    }

    private ApiException changed(Ticket ticket) {
        return new ApiException(HttpStatus.CONFLICT, switch (ticket.getStatus()) {
            case PENDING -> "This reservation is not confirmed yet";
            case VALID -> "Already inside: " + ticket.getAdmitted() + " of " + ticket.getQuantity()
                    + ". Check the number and try again.";
            case USED -> "Everyone in this reservation is already inside";
            case CANCELLED -> "This reservation is cancelled";
            case EXPIRED -> "This reservation has expired";
        });
    }

    private ReservationResponse response(Ticket ticket) {
        return ReservationResponse.from(ticket, events.getById(ticket.getEventId()));
    }

    private Ticket getById(String id) {
        Ticket ticket = mongo.findOne(query(where("id").is(id).and("reference").exists(true)), Ticket.class);
        if (ticket == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Reservation not found");
        }
        return ticket;
    }
}
