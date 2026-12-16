package com.raveos.artistrequest.dto;

import jakarta.validation.constraints.Size;

public record ArtistBookingDecisionRequest(
        @Size(max = 500) String message
) {
}
