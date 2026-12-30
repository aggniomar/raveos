package com.raveos.artistrequest.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "artist_booking_requests")
public class ArtistBookingRequest {

    @Id
    private String id;

    /** For example RA-7K4P2M. Empty on requests older than this field. */
    @Indexed(unique = true, sparse = true)
    private String reference;

    @Indexed
    private String userId;
    private String customerName;
    private String contactEmail;
    @Indexed
    private String artistId;
    private String artistName;
    private BigDecimal quotedPrice;
    private String eventType;
    private LocalDate eventDate;
    private String location;
    private Integer expectedGuests;
    private String description;
    private ArtistBookingRequestStatus status;
    private String managerMessage;
    private boolean notificationRead;
    /** The database erases the record five years after this. The privacy policy says so. */
    @Indexed(expireAfter = "1826d")
    private Instant createdAt;
    private Instant updatedAt;
}
