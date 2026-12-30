package com.raveos.equipment.dto;

import java.time.LocalDateTime;

public record EquipmentOccupancy(
        String eventId,
        String eventName,
        LocalDateTime startsAt,
        LocalDateTime endsAt,
        Integer quantity,
        String eventStatus
) {
}
