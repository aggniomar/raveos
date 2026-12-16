package com.raveos.ticket.dto;

import com.raveos.ticket.entity.Ticket;
import com.raveos.ticket.entity.TicketStatus;

import java.math.BigDecimal;
import java.time.Instant;

public record TicketResponse(
        String id,
        String eventId,
        String customerName,
        String customerEmail,
        String ticketType,
        BigDecimal price,
        TicketStatus status,
        Instant createdAt
) {
    public static TicketResponse from(Ticket ticket) {
        return new TicketResponse(
                ticket.getId(),
                ticket.getEventId(),
                ticket.getCustomerName(),
                ticket.getCustomerEmail(),
                ticket.getTicketType(),
                ticket.getPrice(),
                ticket.getStatus(),
                ticket.getCreatedAt()
        );
    }
}
