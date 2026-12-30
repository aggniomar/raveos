package com.raveos.ticket.service;

import com.raveos.activity.service.ActivityService;
import com.raveos.common.ApiException;
import com.raveos.event.entity.Event;
import com.raveos.event.entity.EventStatus;
import com.raveos.event.service.EventService;
import com.raveos.security.UserPrincipal;
import com.raveos.ticket.dto.PublicTicketRequest;
import com.raveos.ticket.dto.TicketRequest;
import com.raveos.ticket.dto.TicketResponse;
import com.raveos.ticket.entity.Ticket;
import com.raveos.ticket.entity.TicketStatus;
import com.raveos.ticket.repository.TicketRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
public class TicketService {

    private final TicketRepository ticketRepository;
    private final EventService eventService;
    private final ActivityService activityService;

    public TicketService(
            TicketRepository ticketRepository,
            EventService eventService,
            ActivityService activityService
    ) {
        this.ticketRepository = ticketRepository;
        this.eventService = eventService;
        this.activityService = activityService;
    }

    public List<TicketResponse> findAll(String eventId, TicketStatus status) {
        return ticketRepository.findAll().stream()
                .filter(ticket -> eventId == null || eventId.isBlank() || eventId.equals(ticket.getEventId()))
                .filter(ticket -> status == null || ticket.getStatus() == status)
                .map(TicketResponse::from)
                .toList();
    }

    public TicketResponse findById(String id) {
        return TicketResponse.from(getById(id));
    }

    public TicketResponse create(TicketRequest request) {
        return create(request, null);
    }

    private TicketResponse create(TicketRequest request, String userId) {
        eventService.getById(request.eventId());
        eventService.assertTicketFitsCapacity(request.eventId(), occupiesSeat(request.status()), null);
        Ticket ticket = Ticket.builder()
                .userId(userId)
                .eventId(request.eventId())
                .customerName(request.customerName().trim())
                .customerEmail(request.customerEmail().trim().toLowerCase())
                .ticketType(request.ticketType().trim())
                .price(request.price())
                .status(request.status())
                .createdAt(Instant.now())
                .build();
        Ticket saved = ticketRepository.save(ticket);
        eventService.syncEnrollment(saved.getEventId());
        activityService.record("TICKET", "CREATED", "Added a ticket for an event");
        return TicketResponse.from(saved);
    }

    public TicketResponse bookPublic(PublicTicketRequest request, UserPrincipal principal) {
        Event event = eventService.getById(request.eventId());
        if (event.getStatus() != EventStatus.PLANNED && event.getStatus() != EventStatus.CONFIRMED) {
            throw new ApiException(HttpStatus.CONFLICT, "This event is not open for ticket sales");
        }
        String ticketType = eventService.normalizedTicketType(request.ticketType());
        return create(new TicketRequest(
                event.getId(),
                principal.getUser().getName(),
                principal.getUser().getEmail(),
                ticketType,
                eventService.priceForType(event, ticketType),
                TicketStatus.VALID
        ), principal.getId());
    }

    public TicketResponse update(String id, TicketRequest request) {
        eventService.getById(request.eventId());
        eventService.assertTicketFitsCapacity(request.eventId(), occupiesSeat(request.status()), id);
        Ticket ticket = getById(id);
        ticket.setEventId(request.eventId());
        ticket.setCustomerName(request.customerName().trim());
        String email = request.customerEmail().trim().toLowerCase();
        if (!email.equalsIgnoreCase(ticket.getCustomerEmail())) {
            // Now the ticket of another person: it must not appear in the first one's data.
            ticket.setUserId(null);
        }
        ticket.setCustomerEmail(email);
        ticket.setTicketType(request.ticketType().trim());
        ticket.setPrice(request.price());
        ticket.setStatus(request.status());
        Ticket saved = ticketRepository.save(ticket);
        eventService.syncEnrollment(request.eventId());
        return TicketResponse.from(saved);
    }

    public TicketResponse cancel(String id) {
        Ticket ticket = getById(id);
        ticket.setStatus(TicketStatus.CANCELLED);
        Ticket saved = ticketRepository.save(ticket);
        eventService.syncEnrollment(saved.getEventId());
        activityService.record("TICKET", "CANCELLED", "Cancelled a ticket");
        return TicketResponse.from(saved);
    }

    private boolean occupiesSeat(TicketStatus status) {
        return status == TicketStatus.VALID || status == TicketStatus.USED;
    }

    private Ticket getById(String id) {
        return ticketRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Ticket not found"));
    }
}
