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
    public static ArtistPublicResponse from(Artist artist) {
        return new ArtistPublicResponse(
                artist.getId(),
                artist.getName(),
                artist.getStageName(),
                artist.getGenre(),
                artist.getDescription(),
                artist.getImageUrl(),
                artist.getBookingPrice()
        );
    }
}
