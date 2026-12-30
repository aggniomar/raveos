package com.raveos.reservation.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** What the visitor sends. The price is never part of it: the server calculates it. */
public record ReservationRequest(
        @NotBlank String eventId,
        @NotBlank @Size(max = 40) String ticketType,
        @NotNull @Min(1) @Max(6) Integer quantity,
        @NotBlank @Size(min = 2, max = 80) String name,
        @NotBlank @Size(max = 30) String phone,
        @NotNull @AssertTrue(message = "must be accepted") Boolean privacyAccepted,
        @NotNull @Pattern(regexp = "[A-Za-z0-9-]{16,64}") String requestKey
) {
}
