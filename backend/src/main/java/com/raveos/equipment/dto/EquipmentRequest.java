package com.raveos.equipment.dto;

import com.raveos.equipment.entity.EquipmentStatus;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record EquipmentRequest(
        @NotBlank @Size(min = 2, max = 80) String name,
        @NotBlank @Size(max = 60) String category,
        @NotNull @Min(1) Integer quantity,
        @NotNull @Min(0) Integer availableQuantity,
        @NotNull EquipmentStatus status,
        @Size(max = 500) String description,
        @Size(max = 400) String imageUrl
) {
}
