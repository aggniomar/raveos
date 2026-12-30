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
@CompoundIndex(name = "status_expiry", def = "{'status': 1, 'expiresAt': 1}")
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
    /** The price of the whole record: for a reservation, all its people together. */
    private BigDecimal price;
    private TicketStatus status;

    /** How many people this record lets in. More than one only for a reservation. */
    @Builder.Default
    private int quantity = 1;
    /** How many of them are already inside. */
    private int admitted;

    /** Only on a reservation, for example RC-7K4P2M. */
    @Indexed(unique = true, sparse = true)
    private String reference;
    /** Made by the page of the visitor, so a double click gives one reservation. */
    @Indexed(unique = true, sparse = true)
    private String requestKey;
    private String customerPhone;
    private BigDecimal unitPrice;
    /** When a PENDING reservation gives its seats back. */
    private Instant expiresAt;
    /** Marks the tickets cancelled together with their event, to count their seats exactly. */
    private String cancelledWith;

    /** The database erases the record five years after this. The privacy policy says so. */
    @Indexed(expireAfter = "1826d")
    private Instant createdAt;

    public boolean isReservation() {
        return reference != null;
    }
}
