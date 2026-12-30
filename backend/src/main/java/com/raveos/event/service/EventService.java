package com.raveos.event.service;

import com.raveos.activity.service.ActivityService;
import com.raveos.common.ApiException;
import com.raveos.equipment.service.EquipmentService;
import com.raveos.event.dto.EventRequest;
import com.raveos.event.dto.EventResponse;
import com.raveos.event.dto.PublicEventResponse;
import com.raveos.event.entity.Event;
import com.raveos.event.entity.EventEquipmentNeed;
import com.raveos.event.entity.EventStatus;
import com.raveos.event.repository.EventRepository;
import com.raveos.ticket.entity.TicketStatus;
import com.raveos.ticket.repository.TicketRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class EventService {

    private static final List<TicketStatus> OCCUPYING_TICKETS = List.of(TicketStatus.VALID, TicketStatus.USED);

    private final EventRepository eventRepository;
    private final TicketRepository ticketRepository;
    private final EquipmentService equipmentService;
    private final ActivityService activityService;
    private final Clock clock;

    public EventService(
            EventRepository eventRepository,
            TicketRepository ticketRepository,
            EquipmentService equipmentService,
            ActivityService activityService,
            Clock clock
    ) {
        this.eventRepository = eventRepository;
        this.ticketRepository = ticketRepository;
        this.equipmentService = equipmentService;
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
        validateScheduleAndCapacity(null, request);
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
                .expectedAttendance(defaultZero(request.expectedAttendance()))
                .actualAttendance(defaultZero(request.actualAttendance()))
                .theme(emptyToNull(request.theme()))
                .artistName(emptyToNull(request.artistName()))
                .rules(emptyToNull(request.rules()))
                .imageUrls(cleanImages(request.imageUrls()))
                .equipment(equipment)
                .earlyBirdPrice(defaultPrice(request.earlyBirdPrice(), "25"))
                .standardPrice(defaultPrice(request.standardPrice(), "45"))
                .vipPrice(defaultPrice(request.vipPrice(), "90"))
                .createdAt(now)
                .updatedAt(now)
                .build();
        Event saved = eventRepository.save(event);
        equipmentService.refreshAvailability();
        activityService.record("EVENT", "CREATED", "Created event \"" + saved.getName() + "\"");
        return toResponse(saved);
    }

    public EventResponse update(String id, EventRequest request) {
        validateScheduleAndCapacity(id, request);
        Event event = getById(id);
        List<EventEquipmentNeed> equipment = equipmentService.resolveAndReserve(
                request.equipment(), schedule(request), id);
        event.setName(request.name().trim());
        event.setDescription(emptyToNull(request.description()));
        event.setLocation(request.location().trim());
        event.setDate(request.date());
        event.setStartTime(request.startTime());
        event.setEndTime(request.endTime());
        event.setStatus(request.status());
        event.setCapacity(request.capacity());
        event.setExpectedAttendance(defaultZero(request.expectedAttendance()));
        event.setActualAttendance(defaultZero(request.actualAttendance()));
        event.setTheme(emptyToNull(request.theme()));
        event.setArtistName(emptyToNull(request.artistName()));
        event.setRules(emptyToNull(request.rules()));
        event.setImageUrls(cleanImages(request.imageUrls()));
        event.setEquipment(equipment);
        event.setEarlyBirdPrice(defaultPrice(request.earlyBirdPrice(), "25"));
        event.setStandardPrice(defaultPrice(request.standardPrice(), "45"));
        event.setVipPrice(defaultPrice(request.vipPrice(), "90"));
        event.setUpdatedAt(Instant.now());
        Event saved = eventRepository.save(event);
        equipmentService.refreshAvailability();
        activityService.record("EVENT", "UPDATED", "Updated event \"" + saved.getName() + "\"");
        return toResponse(saved);
    }

    public EventResponse cancel(String id) {
        Event event = getById(id);
        event.setStatus(EventStatus.CANCELLED);
        event.setUpdatedAt(Instant.now());
        Event saved = eventRepository.save(event);
        equipmentService.refreshAvailability();
        activityService.record("EVENT", "CANCELLED", "Cancelled event \"" + saved.getName() + "\"");
        return toResponse(saved);
    }

    public void delete(String id) {
        Event event = getById(id);
        eventRepository.delete(event);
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
        return upcoming().stream()
                .filter(event -> event.getStatus() == EventStatus.PLANNED
                        || event.getStatus() == EventStatus.CONFIRMED)
                .limit(12)
                .map(this::toPublicResponse)
                .toList();
    }

    public PublicEventResponse publicById(String id) {
        Event event = getById(id);
        if (event.getStatus() == EventStatus.CANCELLED) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Event not found");
        }
        return toPublicResponse(event);
    }

    private PublicEventResponse toPublicResponse(Event event) {
        return PublicEventResponse.from(event, occupyingTicketCount(event.getId()));
    }

    public EventResponse syncEnrollment(String eventId) {
        Event event = getById(eventId);
        int tickets = (int) occupyingTicketCount(eventId);
        if (event.getStatus() == EventStatus.PLANNED || event.getStatus() == EventStatus.CONFIRMED) {
            event.setActualAttendance(tickets);
            event.setUpdatedAt(Instant.now());
            event = eventRepository.save(event);
        } else if (tickets > defaultZero(event.getActualAttendance())) {
            event.setActualAttendance(tickets);
            event.setUpdatedAt(Instant.now());
            event = eventRepository.save(event);
        }
        return EventResponse.from(event, tickets);
    }

    public long occupyingTicketCount(String eventId) {
        if (eventId == null || eventId.isBlank()) {
            return 0;
        }
        return ticketRepository.countByEventIdAndStatusIn(eventId, OCCUPYING_TICKETS);
    }

    public void assertTicketFitsCapacity(String eventId, boolean occupiesSeat, String excludeTicketId) {
        if (!occupiesSeat) {
            return;
        }
        Event event = getById(eventId);
        long occupied = ticketRepository.findByEventId(eventId).stream()
                .filter(ticket -> OCCUPYING_TICKETS.contains(ticket.getStatus()))
                .filter(ticket -> excludeTicketId == null || !excludeTicketId.equals(ticket.getId()))
                .count();
        if (occupied + 1 > event.getCapacity()) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "Event capacity (" + event.getCapacity() + ") cannot be exceeded by tickets"
            );
        }
    }

    private Event schedule(EventRequest request) {
        return Event.builder()
                .date(request.date())
                .startTime(request.startTime())
                .endTime(request.endTime())
                .status(request.status())
                .build();
    }

    private void validateScheduleAndCapacity(String eventId, EventRequest request) {
        if (request.endTime().equals(request.startTime())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Start and end time cannot be the same");
        }
        if (request.expectedAttendance() != null && request.expectedAttendance() > request.capacity()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Expected attendance cannot exceed capacity");
        }
        if (request.actualAttendance() != null && request.actualAttendance() > request.capacity()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Actual attendance cannot exceed capacity");
        }
        long tickets = occupyingTicketCount(eventId);
        if (tickets > request.capacity()) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "Event capacity cannot be lower than the number of valid tickets (" + tickets + ")"
            );
        }
    }

    public EventResponse toResponse(Event event) {
        return EventResponse.from(event, (int) occupyingTicketCount(event.getId()));
    }

    public BigDecimal priceForType(Event event, String ticketType) {
        String type = ticketType == null ? "" : ticketType.trim().toUpperCase().replace(' ', '_');
        return switch (type) {
            case "EARLY_BIRD", "EARLYBIRD" -> defaultPrice(event.getEarlyBirdPrice(), "25");
            case "VIP" -> defaultPrice(event.getVipPrice(), "90");
            default -> defaultPrice(event.getStandardPrice(), "45");
        };
    }

    public String normalizedTicketType(String ticketType) {
        String type = ticketType == null ? "" : ticketType.trim().toUpperCase().replace(' ', '_');
        return switch (type) {
            case "EARLY_BIRD", "EARLYBIRD" -> "EARLY_BIRD";
            case "VIP" -> "VIP";
            default -> "STANDARD";
        };
    }

    private Integer defaultZero(Integer value) {
        return value == null ? 0 : value;
    }

    private BigDecimal defaultPrice(BigDecimal value, String fallback) {
        return value == null ? new BigDecimal(fallback) : value;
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
