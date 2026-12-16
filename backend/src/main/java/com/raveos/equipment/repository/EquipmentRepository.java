package com.raveos.equipment.repository;

import com.raveos.equipment.entity.Equipment;
import com.raveos.equipment.entity.EquipmentStatus;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface EquipmentRepository extends MongoRepository<Equipment, String> {

    List<Equipment> findByStatus(EquipmentStatus status);

    List<Equipment> findByCategoryIgnoreCase(String category);
}
