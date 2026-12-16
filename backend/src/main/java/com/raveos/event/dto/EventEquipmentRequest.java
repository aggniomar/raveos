package com.raveos.event.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record EventEquipmentRequest(
        @NotBlank String equipmentId,
        @NotNull @Min(1) Integer quantity
) {
}
