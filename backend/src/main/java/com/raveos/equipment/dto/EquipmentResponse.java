package com.raveos.equipment.dto;

import com.raveos.equipment.entity.Equipment;
import com.raveos.equipment.entity.EquipmentStatus;

import java.util.List;

public record EquipmentResponse(
        String id,
        String name,
        String category,
        Integer quantity,
        Integer availableQuantity,
        EquipmentStatus status,
        String description,
        String imageUrl,
        List<EquipmentOccupancy> occupancies
) {
    public static EquipmentResponse from(Equipment equipment) {
        return from(equipment, List.of());
    }

    public static EquipmentResponse from(Equipment equipment, List<EquipmentOccupancy> occupancies) {
        return new EquipmentResponse(
                equipment.getId(),
                equipment.getName(),
                equipment.getCategory(),
                equipment.getQuantity(),
                equipment.getAvailableQuantity(),
                equipment.getStatus(),
                equipment.getDescription(),
                equipment.getImageUrl(),
                occupancies == null ? List.of() : occupancies
        );
    }
}
