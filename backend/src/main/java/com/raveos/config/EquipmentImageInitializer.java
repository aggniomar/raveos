package com.raveos.config;

import com.raveos.equipment.entity.Equipment;
import com.raveos.equipment.repository.EquipmentRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
@Order(6)
public class EquipmentImageInitializer implements CommandLineRunner {

    private static final Map<String, String> IMAGES = Map.of(
            "Pioneer CDJ-3000",
            "https://images.unsplash.com/photo-1571266028243-d220c6c0b0c0?auto=format&fit=crop&w=900&q=80",
            "Pioneer DJM-900NXS2 Mixer",
            "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=900&q=80",
            "QSC K12.2 Active Speaker",
            "https://images.unsplash.com/photo-1598653222000-6b7b7a552625?auto=format&fit=crop&w=900&q=80",
            "RCF SUB 8004-AS",
            "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=900&q=80",
            "Shure SM58 Microphone",
            "https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=900&q=80",
            "Moving Head Light",
            "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=900&q=80",
            "Fog Machine",
            "https://images.unsplash.com/photo-1470219556471-2d2ac1e0b2c0?auto=format&fit=crop&w=900&q=80",
            "XLR Cable Set",
            "https://images.unsplash.com/photo-1511379938547-c1f69419868d?auto=format&fit=crop&w=900&q=80"
    );

    private static final String FALLBACK =
            "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=900&q=80";

    private final EquipmentRepository equipmentRepository;

    public EquipmentImageInitializer(EquipmentRepository equipmentRepository) {
        this.equipmentRepository = equipmentRepository;
    }

    public static String imageFor(String name) {
        return IMAGES.getOrDefault(name, FALLBACK);
    }

    @Override
    public void run(String... args) {
        List<Equipment> updated = equipmentRepository.findAll().stream()
                .filter(item -> item.getImageUrl() == null || item.getImageUrl().isBlank())
                .peek(item -> item.setImageUrl(imageFor(item.getName())))
                .toList();
        if (!updated.isEmpty()) {
            equipmentRepository.saveAll(updated);
        }
    }
}
