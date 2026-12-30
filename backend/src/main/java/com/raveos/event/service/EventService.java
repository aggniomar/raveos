package com.raveos.event.service;

import com.raveos.activity.service.ActivityService;
import com.raveos.booking.service.ArtistCalendar;
import com.raveos.common.ApiException;
import com.raveos.equipment.service.EquipmentService;
import com.raveos.event.dto.EventRequest;
import com.raveos.event.dto.EventResponse;
import com.raveos.event.dto.PublicEventResponse;
import com.raveos.event.entity.Event;
import com.raveos.event.entity.EventEquipmentNeed;
import com.raveos.event.entity.EventStatus;
import com.raveos.event.repository.EventRepository;
import com.raveos.ticket.repository.TicketRepository;
import com.raveos.ticket.service.SeatService;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import static org.springframework.data.mongodb.core.query.Criteria.where;
import static org.springframework.data.mongodb.core.query.Query.query;

@Service
public class EventService {

    private final EventRepository eventRepository;
    private final TicketRepository ticketRepository;
    private final MongoTemplate mongo;
    private final SeatService seats;
    private final EquipmentService equipmentService;
    private final ArtistCalendar artistCalendar;
    private final ActivityService activityService;
    private final Clock clock;

    public EventService(
            EventRepository eventRepository,
            TicketRepository ticketRepository,
            MongoTemplate mongo,
            SeatService seats,
            EquipmentService equipmentService,
            ArtistCalendar artistCalendar,
            ActivityService activityService,
            Clock clock
    ) {
        this.eventRepository = eventRepository;
        this.ticketRepository = ticketRepository;
        this.mongo = mongo;
        this.seats = seats;
        this.equipmentService = equipmentService;
        this.artistCalendar = artistCalendar;
        this.activityService = activityService;
        this.clock = clock;
    }

    public List<EventResponse> findAll(String query, EventStatus status) {
        List<Event> events;
        if (status != null) {
            events = eventRepository.findByStatus(status);
        } else if (query != null && !query.isBlank()) {
            events = eventRepository.findByNameContainingIgnoreCase(query.trim());
        } else {
            events = eventRepository.findAll();
        }
        if (query != null && !query.isBlank() && status != null) {
            String q = query.trim().toLowerCase();
            events = events.stream()
                    .filter(event -> event.getName().toLowerCase().contains(q)
                            || (event.getLocation() != null && event.getLocation().toLowerCase().contains(q)))
                    .toList();
        }
        return events.stream().map(this::toResponse).toList();
    }

    public EventResponse findById(String id) {
        return toResponse(getById(id));
    }

    public Event getById(String id) {
        return eventRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Event not found"));
    }

    public EventResponse create(EventRequest request) {
        validate(request);
        List<EventEquipmentNeed> equipment = equipmentService.resolveAndReserve(
                request.equipment(), schedule(request), null);
        Instant now = Instant.now();
        Event event = Event.builder()
                .name(request.name().trim())
                .description(emptyToNull(request.description()))
                .location(request.location().trim())
                .date(request.date())
                .startTime(request.startTime())
                .endTime(request.endTime())
                .status(request.status())
                .capacity(request.capacity())
                .reservedSeats(0)
                .expectedAttendance(defaultZero(request.expectedAttendance()))
                .actualAttendance(defaultZero(request.actualAttendance()))
                .theme(emptyToNull(request.theme()))
                .artistName(emptyToNull(request.artistName()))
                .rules(emptyToNull(request.rules()))
                .imageUrls(cleanImages(request.imageUrls()))
                .equipment(equipment)
                .earlyBirdPrice(request.earlyBirdPrice())
                .standardPrice(request.standardPrice())
                .vipPrice(request.vipPrice())
                .createdAt(now)
                .updatedAt(now)
                .build();
        Event saved = eventRepository.save(event);
        equipmentService.refreshAvailability();
        activityService.record("EVENT", "CREATED", "Created event \"" + saved.getName() + "\"");
        return toResponse(saved);
    }

    /** Changes only the fields of the form. Saving the whole event would overwrite the seats sold meanwhile. */
    public EventResponse update(String id, EventRequest request) {
        validate(request);
        refuseArtistClash(getById(id), request);
        seats.taken(id);
        List<EventEquipmentNeed> equipment = equipmentService.resolveAndReserve(
                request.equipment(), schedule(request), id);
        Update change = new Update().set("updatedAt", Instant.now());
        set(change, "name", request.name().trim());
        set(change, "description", emptyToNull(request.description()));
        set(change, "location", request.location().trim());
        set(change, "date", request.date());
        set(change, "startTime", request.startTime());
        set(change, "endTime", request.endTime());
        set(change, "status", request.status());
        set(change, "capacity", request.capacity());
        set(change, "expectedAttendance", defaultZero(request.expectedAttendance()));
        set(change, "actualAttendance", defaultZero(request.actualAttendance()));
        set(change, "theme", emptyToNull(request.theme()));
        set(change, "artistName", emptyToNull(request.artistName()));
        set(change, "rules", emptyToNull(request.rules()));
        set(change, "imageUrls", cleanImages(request.imageUrls()));
        set(change, "equipment", equipment);
        set(change, "earlyBirdPrice", request.earlyBirdPrice());
        set(change, "standardPrice", request.standardPrice());
        set(change, "vipPrice", request.vipPrice());
        if (mongo.updateFirst(query(where("id").is(id).and("reservedSeats").lte(request.capacity())),
                change, Event.class).getMatchedCount() == 0) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Event capacity cannot be lower than the seats already taken (" + seats.taken(id) + ")");
        }
        if (request.status() == EventStatus.CANCELLED) {
            seats.cancelTickets(id);
        }
        equipmentService.refreshAvailability();
        Event saved = getById(id);
        activityService.record("EVENT", "UPDATED", "Updated event \"" + saved.getName() + "\"");
        return toResponse(saved);
    }

    /** Only when the time changes or a cancelled event opens again: other changes cannot create a clash. */
    private void refuseArtistClash(Event current, EventRequest request) {
        Event next = schedule(request);
        next.setId(current.getId());
        if (current.getStatus() == EventStatus.CANCELLED || current.getDate() == null
                || !next.startsAt().equals(current.startsAt()) || !next.endsAt().equals(current.endsAt())) {
            artistCalendar.refuseClashes(next);
        }
    }

    private void set(Update change, String field, Object value) {
        if (value == null) {
            change.unset(field);
        } else {
            change.set(field, value);
        }
    }

    /** The event first, so no new ticket can be sold, then its tickets. */
    public EventResponse cancel(String id) {
        getById(id);
        mongo.updateFirst(query(where("id").is(id)),
                new Update().set("status", EventStatus.CANCELLED).set("updatedAt", Instant.now()), Event.class);
        seats.cancelTickets(id);
        equipmentService.refreshAvailability();
        Event saved = getById(id);
        activityService.record("EVENT", "CANCELLED", "Cancelled event \"" + saved.getName() + "\"");
        return toResponse(saved);
    }

    /** Even cancelled tickets keep their event: people may still ask about them. */
    public void delete(String id) {
        Event event = getById(id);
        seats.taken(id);
        // The second check is part of the deletion itself, for a ticket sold at this very moment.
        if (ticketRepository.existsByEventId(id)
                || mongo.remove(query(where("id").is(id).and("reservedSeats").is(0)), Event.class)
                        .getDeletedCount() == 0) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "This event has tickets and cannot be deleted. You can cancel it instead.");
        }
        equipmentService.refreshAvailability();
        activityService.record("EVENT", "DELETED", "Deleted event \"" + event.getName() + "\"");
    }

    /** Events that are not cancelled and not over yet. A night stays here until it really ends. */
    public List<Event> upcoming() {
        LocalDateTime now = LocalDateTime.now(clock);
        // Two days back: last night's event, and older records saved one hour early.
        return eventRepository
                .findByDateGreaterThanEqualAndStatusNotOrderByDateAsc(
                        now.toLocalDate().minusDays(2), EventStatus.CANCELLED)
                .stream()
                .filter(event -> !event.hasEnded(now))
                .toList();
    }

    public List<PublicEventResponse> publicUpcoming() {
        seats.releaseExpired();
        return upcoming().stream()
                .filter(event -> event.getStatus() == EventStatus.PLANNED
                        || event.getStatus() == EventStatus.CONFIRMED)
                .limit(12)
                .map(this::toPublicResponse)
                .toList();
    }

    public PublicEventResponse publicById(String id) {
        seats.releaseExpired();
        Event event = getById(id);
        if (event.getStatus() == EventStatus.CANCELLED) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Event not found");
        }
        return toPublicResponse(event);
    }

    private PublicEventResponse toPublicResponse(Event event) {
        return PublicEventResponse.from(event, seatsTaken(event));
    }

    public EventResponse toResponse(Event event) {
        return EventResponse.from(event, seatsTaken(event));
    }

    /** Already in the event. Only an event older than the counter needs one count, once. */
    private int seatsTaken(Event event) {
        return event.getReservedSeats() == null ? seats.taken(event.getId()) : event.getReservedSeats();
    }

    /** Several events in one read. The ones that no longer exist are left out. */
    public Map<String, Event> byIds(Collection<String> ids) {
        return eventRepository.findAllById(ids).stream().collect(Collectors.toMap(Event::getId, Function.identity()));
    }

    public List<String> idsNamed(Pattern name) {
        return mongo.findDistinct(query(where("name").regex(name)), "_id", Event.class, Object.class)
                .stream().map(Object::toString).toList();
    }

    private Event schedule(EventRequest request) {
        return Event.builder()
                .date(request.date())
                .startTime(request.startTime())
                .endTime(request.endTime())
                .status(request.status())
                .build();
    }

    private void validate(EventRequest request) {
        if (request.endTime().equals(request.startTime())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Start and end time cannot be the same");
        }
        if (request.expectedAttendance() != null && request.expectedAttendance() > request.capacity()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Expected attendance cannot exceed capacity");
        }
        if (request.actualAttendance() != null && request.actualAttendance() > request.capacity()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Actual attendance cannot exceed capacity");
        }
    }

    private Integer defaultZero(Integer value) {
        return value == null ? 0 : value;
    }

    private List<String> cleanImages(List<String> imageUrls) {
        if (imageUrls == null) {
            return List.of();
        }
        return imageUrls.stream()
                .filter(url -> url != null && !url.isBlank())
                .map(String::trim)
                .limit(8)
                .toList();
    }

    private String emptyToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
