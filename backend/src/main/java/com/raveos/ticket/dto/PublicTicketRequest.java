package com.raveos.ticket.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PublicTicketRequest(
        @NotBlank String eventId,
        @NotBlank @Size(max = 40) String ticketType
) {
}
