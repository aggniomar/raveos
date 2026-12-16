package com.raveos.artist.dto;

import com.raveos.artist.entity.ArtistStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ArtistProfileUpdateRequest(
        @NotBlank @Size(max = 80) String stageName,
        @NotBlank @Size(max = 60) String genre,
        @Size(max = 30) String phone,
        @Size(max = 800) String description,
        @Size(max = 400) String imageUrl,
        @NotNull @DecimalMin("0.0") BigDecimal bookingPrice,
        @NotNull ArtistStatus status
) {
}
