package com.raveos.equipment.dto;

import java.time.LocalDate;

public record EquipmentOccupancy(
        String eventId,
        String eventName,
        LocalDate occupiedFrom,
        LocalDate occupiedTo,
        Integer quantity,
        String eventStatus
) {
}
