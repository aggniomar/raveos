package com.raveos.reservation.dto;

import com.raveos.event.entity.Event;
import com.raveos.ticket.entity.Ticket;
import com.raveos.ticket.entity.TicketStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

/** What the visitor gets back. The link is empty while the club has no WhatsApp number. */
public record ReservationReceipt(
        String reference,
        TicketStatus status,
        String eventName,
        LocalDate date,
        LocalTime startTime,
        String location,
        String ticketType,
        int quantity,
        BigDecimal unitPrice,
        BigDecimal total,
        String name,
        Instant expiresAt,
        String whatsappUrl
) {
    public static ReservationReceipt from(Ticket ticket, Event event, String whatsappUrl) {
        return new ReservationReceipt(
                ticket.getReference(),
                ticket.getStatus(),
                event.getName(),
                event.getDate(),
                event.getStartTime(),
                event.getLocation(),
                ticket.getTicketType(),
                ticket.getQuantity(),
                ticket.getUnitPrice(),
                ticket.getPrice(),
                ticket.getCustomerName(),
                ticket.getExpiresAt(),
                whatsappUrl
        );
    }
}
