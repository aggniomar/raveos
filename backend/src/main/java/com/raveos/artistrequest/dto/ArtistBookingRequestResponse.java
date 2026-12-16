package com.raveos.artistrequest.dto;

import com.raveos.artistrequest.entity.ArtistBookingRequest;
import com.raveos.artistrequest.entity.ArtistBookingRequestStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record ArtistBookingRequestResponse(
        String id,
        String customerName,
        String contactEmail,
        String artistId,
        String artistName,
        BigDecimal quotedPrice,
        String eventType,
        LocalDate eventDate,
        String location,
        Integer expectedGuests,
        String description,
        ArtistBookingRequestStatus status,
        String managerMessage,
        boolean notificationRead,
        Instant createdAt,
        Instant updatedAt
) {
    public static ArtistBookingRequestResponse from(ArtistBookingRequest request) {
        return new ArtistBookingRequestResponse(
                request.getId(),
                request.getCustomerName(),
                request.getContactEmail(),
                request.getArtistId(),
                request.getArtistName(),
                request.getQuotedPrice(),
                request.getEventType(),
                request.getEventDate(),
                request.getLocation(),
                request.getExpectedGuests(),
                request.getDescription(),
                request.getStatus(),
                request.getManagerMessage(),
                request.isNotificationRead(),
                request.getCreatedAt(),
                request.getUpdatedAt()
        );
    }
}
