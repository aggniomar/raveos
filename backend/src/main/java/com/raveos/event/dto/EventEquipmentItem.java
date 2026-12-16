package com.raveos.event.dto;

public record EventEquipmentItem(
        String equipmentId,
        String name,
        Integer quantity
) {
}
