package com.raveos.artistapplication.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ArtistApplicationCreate(
        @NotBlank @Size(min = 2, max = 80) String stageName,
        @NotBlank @Size(max = 60) String genre,
        @Size(max = 30) String phone,
        @NotBlank @Size(min = 20, max = 800) String description,
        @Size(max = 400) String imageUrl,
        @NotNull @DecimalMin("0.0") BigDecimal bookingPrice,
        @AssertTrue(message = "You must accept the artist rules and conditions")
        boolean acceptedRules
) {
}
