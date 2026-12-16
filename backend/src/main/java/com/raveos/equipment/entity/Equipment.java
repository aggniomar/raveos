package com.raveos.equipment.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "equipment")
public class Equipment {

    @Id
    private String id;

    private String name;
    private String category;
    private Integer quantity;
    private Integer availableQuantity;
    private EquipmentStatus status;
    private String description;
    private String imageUrl;
}
