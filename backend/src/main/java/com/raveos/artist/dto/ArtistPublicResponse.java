package com.raveos.artist.dto;

import com.raveos.artist.entity.Artist;

import java.math.BigDecimal;

public record ArtistPublicResponse(
        String id,
        String name,
        String stageName,
        String genre,
        String description,
        String imageUrl,
        BigDecimal bookingPrice
) {
    /** The real name is shown only when there is no stage name. */
    public static ArtistPublicResponse from(Artist artist) {
        return new ArtistPublicResponse(
                artist.getId(),
                hasStageName(artist) ? artist.getStageName() : artist.getName(),
                artist.getStageName(),
                artist.getGenre(),
                artist.getDescription(),
                artist.getImageUrl(),
                artist.getBookingPrice()
        );
    }

    private static boolean hasStageName(Artist artist) {
        return artist.getStageName() != null && !artist.getStageName().isBlank();
    }
}
