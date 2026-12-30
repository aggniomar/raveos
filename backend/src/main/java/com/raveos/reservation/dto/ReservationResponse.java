package com.raveos.reservation.dto;

import com.raveos.event.entity.Event;
import com.raveos.ticket.entity.Ticket;
import com.raveos.ticket.entity.TicketStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/** What the team sees. */
public record ReservationResponse(
        String id,
        String reference,
        TicketStatus status,
        String eventId,
        String eventName,
        LocalDate eventDate,
        String ticketType,
        int quantity,
        int admitted,
        BigDecimal total,
        String name,
        String phone,
        Instant createdAt,
        Instant expiresAt
) {
    public static ReservationResponse from(Ticket ticket, Event event) {
        return new ReservationResponse(
                ticket.getId(),
                ticket.getReference(),
                ticket.getStatus(),
                ticket.getEventId(),
                event == null ? null : event.getName(),
                event == null ? null : event.getDate(),
                ticket.getTicketType(),
                ticket.getQuantity(),
                ticket.getAdmitted(),
                ticket.getPrice(),
                ticket.getCustomerName(),
                ticket.getCustomerPhone(),
                ticket.getCreatedAt(),
                ticket.getExpiresAt()
        );
    }
}
