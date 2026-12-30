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
        String customerPhone,
        String reference,
        int quantity,
        int admitted,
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
                ticket.getCustomerPhone(),
                ticket.getReference(),
                ticket.getQuantity(),
                ticket.getAdmitted(),
                ticket.getTicketType(),
                ticket.getPrice(),
                ticket.getStatus(),
                ticket.getCreatedAt()
        );
    }
}
