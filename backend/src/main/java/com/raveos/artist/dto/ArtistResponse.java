package com.raveos.artist.dto;

import com.raveos.artist.entity.Artist;
import com.raveos.artist.entity.ArtistStatus;

import java.math.BigDecimal;
import java.time.Instant;

public record ArtistResponse(
        String id,
        String userId,
        String name,
        String stageName,
        String genre,
        String email,
        String phone,
        String description,
        String imageUrl,
        BigDecimal bookingPrice,
        ArtistStatus status,
        Instant createdAt
) {
    public static ArtistResponse from(Artist artist) {
        return new ArtistResponse(
                artist.getId(),
                artist.getUserId(),
                artist.getName(),
                artist.getStageName(),
                artist.getGenre(),
                artist.getEmail(),
                artist.getPhone(),
                artist.getDescription(),
                artist.getImageUrl(),
                artist.getBookingPrice(),
                artist.getStatus(),
                artist.getCreatedAt()
        );
    }
}
