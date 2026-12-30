package com.raveos.ticket.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "tickets")
@CompoundIndex(name = "event_status", def = "{'eventId': 1, 'status': 1}")
public class Ticket {

    @Id
    private String id;

    /** The account that owns this ticket. Empty when staff added it. */
    @Indexed
    private String userId;

    private String eventId;
    private String customerName;
    private String customerEmail;
    private String ticketType;
    private BigDecimal price;
    private TicketStatus status;
    /** The database erases the record five years after this. The privacy policy says so. */
    @Indexed(expireAfter = "1826d")
    private Instant createdAt;
}
