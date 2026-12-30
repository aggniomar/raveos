package com.raveos.reservation.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** alreadyAdmitted is what the screen at the door shows, so two doors cannot count one group twice. */
public record AdmitRequest(
        @NotNull @Min(1) @Max(6) Integer people,
        @NotNull @Min(0) Integer alreadyAdmitted
) {
}
