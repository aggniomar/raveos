package com.raveos.artist.dto;

import com.raveos.artist.entity.ArtistStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ArtistRequest(
        @NotBlank @Size(min = 2, max = 80) String name,
        @Size(max = 80) String stageName,
        @NotBlank @Size(max = 60) String genre,
        @Pattern(regexp = "^$|^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$", message = "must be a valid email")
        String email,
        @Size(max = 30) String phone,
        @Size(max = 800) String description,
        @Size(max = 400) String imageUrl,
        @NotNull @jakarta.validation.constraints.DecimalMin("0.0") BigDecimal bookingPrice,
        @NotNull ArtistStatus status
) {
}
