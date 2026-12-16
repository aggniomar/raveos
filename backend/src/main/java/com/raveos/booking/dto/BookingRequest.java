package com.raveos.booking.dto;

import com.raveos.booking.entity.BookingStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record BookingRequest(
        @NotBlank String eventId,
        String artistId,
        @NotNull LocalDate bookingDate,
        @NotNull BookingStatus status,
        @NotNull @DecimalMin("0.0") BigDecimal amount,
        @Size(max = 500) String notes
) {
}
