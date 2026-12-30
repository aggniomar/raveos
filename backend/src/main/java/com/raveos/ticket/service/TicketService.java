package com.raveos.ticket.service;

import com.raveos.activity.service.ActivityService;
import com.raveos.common.ApiException;
import com.raveos.common.PageResponse;
import com.raveos.common.TextSearch;
import com.raveos.event.entity.Event;
import com.raveos.event.entity.EventStatus;
import com.raveos.event.service.EventService;
import com.raveos.ticket.dto.TicketRequest;
import com.raveos.ticket.dto.TicketResponse;
import com.raveos.ticket.dto.TicketStatsResponse;
import com.raveos.ticket.entity.Ticket;
import com.raveos.ticket.entity.TicketStatus;
import com.raveos.ticket.entity.TicketType;
import com.raveos.ticket.repository.TicketRepository;
import org.bson.Document;
import org.bson.types.Decimal128;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.regex.Pattern;

import static org.springframework.data.mongodb.core.query.Criteria.where;
import static org.springframework.data.mongodb.core.query.Query.query;

@Service
public class TicketService {

    private final TicketRepository ticketRepository;
    private final MongoTemplate mongo;
    private final EventService eventService;
    private final SeatService seats;
    private final ActivityService activityService;

    public TicketService(
            TicketRepository ticketRepository,
            MongoTemplate mongo,
            EventService eventService,
            SeatService seats,
            ActivityService activityService
    ) {
        this.ticketRepository = ticketRepository;
        this.mongo = mongo;
        this.eventService = eventService;
        this.seats = seats;
        this.activityService = activityService;
    }

    public PageResponse<TicketResponse> find(String eventId, TicketStatus status, String text, int page, int size) {
        seats.releaseExpired();
        PageRequest pageable = PageResponse.newestFirst(page, size);
        Query query = new Query();
        if (eventId != null && !eventId.isBlank()) {
            query.addCriteria(where("eventId").is(eventId));
        }
        if (status != null) {
            query.addCriteria(where("status").is(status));
        }
        if (text != null && !text.isBlank()) {
            Pattern pattern = TextSearch.containing(text);
            query.addCriteria(new Criteria().orOperator(
                    where("customerName").regex(pattern),
                    where("customerEmail").regex(pattern),
                    where("ticketType").regex(pattern),
                    where("reference").regex(pattern),
                    where("eventId").in(eventService.idsNamed(pattern))));
        }
        long total = mongo.count(query, Ticket.class);
        List<Ticket> tickets = mongo.find(query.with(pageable), Ticket.class);
        return PageResponse.from(new PageImpl<>(tickets, pageable, total), TicketResponse::from);
    }

    public TicketStatsResponse stats() {
        Document figures = mongo.getCollection(mongo.getCollectionName(Ticket.class)).aggregate(List.of(
                Document.parse("""
                        { $group: { _id: null,
                            total: { $sum: { $ifNull: [ '$quantity', 1 ] } },
                            valid: { $sum: { $cond: [ { $eq: [ '$status', 'VALID' ] },
                                { $ifNull: [ '$quantity', 1 ] }, 0 ] } },
                            used: { $sum: { $cond: [ { $eq: [ '$status', 'USED' ] },
                                { $ifNull: [ '$quantity', 1 ] }, 0 ] } },
                            revenue: { $sum: { $cond: [ { $in: [ '$status', [ 'VALID', 'USED' ] ] },
                                { $toDecimal: '$price' }, 0 ] } } } }"""))).first();
        if (figures == null) {
            return new TicketStatsResponse(0, 0, 0, BigDecimal.ZERO);
        }
        Object revenue = figures.get("revenue");
        return new TicketStatsResponse(
                number(figures, "total"), number(figures, "valid"), number(figures, "used"),
                revenue instanceof Decimal128 exact ? exact.bigDecimalValue() : new BigDecimal(revenue.toString()));
    }

    private static long number(Document figures, String name) {
        return figures.get(name, Number.class).longValue();
    }

    public TicketResponse findById(String id) {
        return TicketResponse.from(getById(id));
    }

    public TicketResponse create(TicketRequest request) {
        refuseReservationStatus(request);
        eventService.getById(request.eventId());
        Ticket ticket = Ticket.builder()
                .eventId(request.eventId())
                .customerName(request.customerName().trim())
                .customerEmail(request.customerEmail().trim().toLowerCase())
                .ticketType(TicketType.from(request.ticketType()).name())
                .price(request.price())
                .status(request.status())
                .createdAt(Instant.now())
                .build();
        if (ticket.getStatus().takesSeat()) {
            seats.reserve(ticket.getEventId(), 1);
        }
        Ticket saved;
        try {
            saved = ticketRepository.save(ticket);
        } catch (RuntimeException ex) {
            if (ticket.getStatus().takesSeat()) {
                seats.release(ticket.getEventId(), 1);
            }
            throw ex;
        }
        refuseIfEventWasCancelled(saved);
        activityService.record("TICKET", "CREATED", "Added a ticket for an event");
        return TicketResponse.from(saved);
    }

    /** Takes the new seat first, then changes the ticket, then frees the old seat. */
    public TicketResponse update(String id, TicketRequest request) {
        refuseReservationStatus(request);
        Ticket old = plainTicket(id);
        eventService.getById(request.eventId());
        Update change = new Update()
                .set("eventId", request.eventId())
                .set("customerName", request.customerName().trim())
                .set("ticketType", TicketType.from(request.ticketType()).name())
                .set("price", request.price())
                .set("status", request.status());
        String email = request.customerEmail().trim().toLowerCase();
        change.set("customerEmail", email);
        if (!email.equalsIgnoreCase(old.getCustomerEmail())) {
            // Now the ticket of another person: it must not appear in the first one's data.
            change.unset("userId");
        }

        boolean moved = !request.eventId().equals(old.getEventId());
        boolean takesSeat = request.status().takesSeat() && (moved || !old.getStatus().takesSeat());
        boolean freesSeat = old.getStatus().takesSeat() && (moved || !request.status().takesSeat());
        if (freesSeat) {
            countSeats(old.getEventId());
        }
        if (takesSeat) {
            seats.reserve(request.eventId(), 1);
        }
        boolean changed = false;
        try {
            // Only if nobody has moved, used or cancelled it since it was read.
            changed = mongo.updateFirst(query(where("id").is(id)
                            .and("eventId").is(old.getEventId()).and("status").is(old.getStatus())),
                    change, Ticket.class).getMatchedCount() == 1;
        } finally {
            if (!changed && takesSeat) {
                seats.release(request.eventId(), 1);
            }
        }
        if (!changed) {
            throw new ApiException(HttpStatus.CONFLICT, "Someone else has just changed this ticket. Please try again.");
        }
        if (freesSeat) {
            seats.release(old.getEventId(), 1);
        }
        Ticket saved = getById(id);
        if (takesSeat) {
            refuseIfEventWasCancelled(saved);
        }
        return TicketResponse.from(saved);
    }

    public TicketResponse cancel(String id) {
        countSeats(plainTicket(id).getEventId());
        if (free(id)) {
            activityService.record("TICKET", "CANCELLED", "Cancelled a ticket");
        }
        return findById(id);
    }

    /** Cancels a ticket and frees its seat. False if it was already cancelled, so a seat is freed once only. */
    private boolean free(String id) {
        Ticket before = mongo.findAndModify(
                query(where("id").is(id).and("status").in(TicketStatus.SEATED)),
                new Update().set("status", TicketStatus.CANCELLED), Ticket.class);
        if (before != null) {
            seats.release(before.getEventId(), 1);
        }
        return before != null;
    }

    /**
     * An event can be cancelled between taking the seat and saving the ticket. Then the
     * cancellation may have missed this ticket, so it is cancelled here.
     */
    private void refuseIfEventWasCancelled(Ticket ticket) {
        if (ticket.getStatus().takesSeat()
                && eventService.getById(ticket.getEventId()).getStatus() == EventStatus.CANCELLED) {
            free(ticket.getId());
            throw new ApiException(HttpStatus.CONFLICT, "This event has just been cancelled");
        }
    }

    /** Old events are counted before a ticket changes. A deleted event has nothing to count. */
    private void countSeats(String eventId) {
        if (mongo.exists(query(where("id").is(eventId)), Event.class)) {
            seats.taken(eventId);
        }
    }

    private void refuseReservationStatus(TicketRequest request) {
        if (request.status() == TicketStatus.PENDING || request.status() == TicketStatus.EXPIRED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only a reservation can have this status");
        }
    }

    /** A reservation holds several seats and has its own rules: see ReservationService. */
    private Ticket plainTicket(String id) {
        Ticket ticket = getById(id);
        if (ticket.isReservation()) {
            throw new ApiException(HttpStatus.CONFLICT, "Change this one on the Reservations page");
        }
        return ticket;
    }

    private Ticket getById(String id) {
        return ticketRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Ticket not found"));
    }
}
