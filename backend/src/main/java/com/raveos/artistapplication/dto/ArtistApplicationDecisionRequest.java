package com.raveos.artistapplication.dto;

import jakarta.validation.constraints.Size;

public record ArtistApplicationDecisionRequest(
        @Size(max = 500) String message
) {
}
