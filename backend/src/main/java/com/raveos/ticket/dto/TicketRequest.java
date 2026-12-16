package com.raveos.ticket.dto;

import com.raveos.ticket.entity.TicketStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record TicketRequest(
        @NotBlank String eventId,
        @NotBlank @Size(min = 2, max = 80) String customerName,
        @NotBlank @Email String customerEmail,
        @NotBlank @Size(max = 40) String ticketType,
        @NotNull @DecimalMin("0.0") BigDecimal price,
        @NotNull TicketStatus status
) {
}
