package com.raveos.artistrequest.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record ArtistBookingRequestCreate(
        @NotBlank String artistId,
        @NotBlank @Size(max = 80) String eventType,
        @NotNull @FutureOrPresent LocalDate eventDate,
        @NotBlank @Size(max = 160) String location,
        @Min(1) Integer expectedGuests,
        @NotBlank @Size(min = 20, max = 1500) String description,
        @NotBlank @Email @Size(max = 120) String contactEmail
) {
}
