package com.raveos.ticket.service;

import com.raveos.common.ApiException;
import com.raveos.event.entity.Event;
import com.raveos.event.entity.EventStatus;
import com.raveos.ticket.entity.Ticket;
import com.raveos.ticket.entity.TicketStatus;
import org.springframework.data.mongodb.MongoExpression;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.util.UUID;

import static org.springframework.data.mongodb.core.query.Criteria.where;
import static org.springframework.data.mongodb.core.query.Query.query;

/**
 * The only place that changes {@code Event.reservedSeats}. Each change is one database operation,
 * so two people can never take the same last seat, even on two copies of the application.
 */
@Service
public class SeatService {

    private final MongoTemplate mongo;
    private final Clock clock;

    public SeatService(MongoTemplate mongo, Clock clock) {
        this.mongo = mongo;
        this.clock = clock;
    }

    /** Takes seats, or refuses when the event is not open or has not enough of them. */
    public void reserve(String eventId, int seats) {
        releaseExpired();
        taken(eventId);
        Query enoughSeats = query(where("id").is(eventId)
                .and("status").in(EventStatus.PLANNED, EventStatus.CONFIRMED));
        enoughSeats.addCriteria(Criteria.expr(MongoExpression.create(
                "{ $lte: [ { $add: [ '$reservedSeats', ?0 ] }, '$capacity' ] }", seats)));
        if (mongo.updateFirst(enoughSeats, new Update().inc("reservedSeats", seats), Event.class)
                .getMatchedCount() == 0) {
            throw refusal(find(eventId));
        }
    }

    /**
     * Gives seats back. Call it only after changing the ticket, and only if that change succeeded.
     * {@link #taken} must have run before the change, or an old event would count it twice.
     */
    public void release(String eventId, long seats) {
        mongo.updateFirst(query(where("id").is(eventId)), new Update().inc("reservedSeats", -seats), Event.class);
    }

    /**
     * Ends the reservations that nobody confirmed in time. Called when someone reserves or opens a
     * list, because a server that sleeps cannot run a timer.
     */
    public void releaseExpired() {
        Query expired = query(where("status").is(TicketStatus.PENDING).and("expiresAt").lte(clock.instant()));
        Ticket ticket;
        while ((ticket = mongo.findAndModify(expired,
                new Update().set("status", TicketStatus.EXPIRED), Ticket.class)) != null) {
            release(ticket.getEventId(), ticket.getQuantity());
        }
    }

    /** The seats taken. An event saved before this counter existed is counted once, from its tickets. */
    public int taken(String eventId) {
        Event event = find(eventId);
        if (event.getReservedSeats() == null) {
            long tickets = mongo.count(query(where("eventId").is(eventId)
                    .and("status").in(TicketStatus.SEATED)), Ticket.class);
            // Does nothing if someone else has just counted.
            mongo.updateFirst(query(where("id").is(eventId).and("reservedSeats").isNull()),
                    new Update().set("reservedSeats", (int) tickets), Event.class);
            event = find(eventId);
        }
        return event.getReservedSeats();
    }

    /**
     * Cancels the tickets that are not used yet. The event must already be marked as cancelled. A
     * group that is already partly inside is closed as USED: nobody else can come in.
     */
    public void cancelTickets(String eventId) {
        taken(eventId);
        String together = UUID.randomUUID().toString();
        mongo.updateMulti(
                query(where("eventId").is(eventId)
                        .and("status").in(TicketStatus.PENDING, TicketStatus.VALID)
                        .and("admitted").not().gt(0)),
                new Update().set("status", TicketStatus.CANCELLED).set("cancelledWith", together), Ticket.class);
        mongo.updateMulti(
                query(where("eventId").is(eventId).and("status").is(TicketStatus.VALID).and("admitted").gt(0)),
                new Update().set("status", TicketStatus.USED), Ticket.class);
        int freed = mongo.find(query(where("eventId").is(eventId).and("cancelledWith").is(together)), Ticket.class)
                .stream().mapToInt(Ticket::getQuantity).sum();
        if (freed > 0) {
            release(eventId, freed);
        }
    }

    private ApiException refusal(Event event) {
        if (event.getStatus() != EventStatus.PLANNED && event.getStatus() != EventStatus.CONFIRMED) {
            return new ApiException(HttpStatus.CONFLICT, "This event is not open for tickets");
        }
        return new ApiException(HttpStatus.CONFLICT,
                "Not enough seats left: " + event.getReservedSeats() + " of " + event.getCapacity() + " are taken");
    }

    private Event find(String eventId) {
        Event event = mongo.findById(eventId, Event.class);
        if (event == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Event not found");
        }
        return event;
    }
}
