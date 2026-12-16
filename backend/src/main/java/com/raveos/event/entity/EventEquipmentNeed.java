package com.raveos.event.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EventEquipmentNeed {

    private String equipmentId;
    private String name;
    private Integer quantity;
}
