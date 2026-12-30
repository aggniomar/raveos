package com.raveos.artistapplication.dto;

import com.raveos.artistapplication.entity.ArtistApplication;
import com.raveos.artistapplication.entity.ArtistApplicationStatus;

import java.math.BigDecimal;
import java.time.Instant;

public record ArtistApplicationResponse(
        String id,
        String userId,
        String userName,
        String userEmail,
        String stageName,
        String genre,
        String phone,
        String description,
        String imageUrl,
        BigDecimal bookingPrice,
        boolean acceptedRules,
        ArtistApplicationStatus status,
        String managerMessage,
        String decidedBy,
        Instant createdAt,
        Instant decidedAt
) {
    /** For the applicant, without the email of the colleague who decided. */
    public static ArtistApplicationResponse forApplicant(ArtistApplication application) {
        return build(application, null);
    }

    public static ArtistApplicationResponse from(ArtistApplication application) {
        return build(application, application.getDecidedBy());
    }

    private static ArtistApplicationResponse build(ArtistApplication application, String decidedBy) {
        return new ArtistApplicationResponse(
                application.getId(),
                application.getUserId(),
                application.getUserName(),
                application.getUserEmail(),
                application.getStageName(),
                application.getGenre(),
                application.getPhone(),
                application.getDescription(),
                application.getImageUrl(),
                application.getBookingPrice(),
                application.isAcceptedRules(),
                application.getStatus(),
                application.getManagerMessage(),
                decidedBy,
                application.getCreatedAt(),
                application.getDecidedAt()
        );
    }
}
