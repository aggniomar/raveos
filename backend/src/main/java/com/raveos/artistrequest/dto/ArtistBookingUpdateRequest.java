package com.raveos.artistrequest.dto;

import jakarta.validation.constraints.Size;

public record ArtistBookingUpdateRequest(
        @Size(max = 500) String message
) {
}
