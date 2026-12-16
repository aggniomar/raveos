package com.raveos.config;

import com.raveos.equipment.entity.Equipment;
import com.raveos.equipment.repository.EquipmentRepository;
import com.raveos.equipment.service.EquipmentService;
import com.raveos.event.entity.Event;
import com.raveos.event.entity.EventEquipmentNeed;
import com.raveos.event.repository.EventRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Component
@Order(5)
public class EventEquipmentInitializer implements CommandLineRunner {

    private static final Map<String, int[]> KITS = Map.of(
            "Warehouse Sessions Vol. 3", new int[]{2, 1, 4, 2, 0, 6, 10},
            "Neon Nights Opening", new int[]{2, 1, 4, 0, 2, 4, 8},
            "Rooftop Sunset Session", new int[]{2, 1, 2, 0, 2, 0, 6},
            "Afro House Night", new int[]{2, 1, 4, 2, 0, 4, 8},
            "Deep House Marathon", new int[]{2, 1, 4, 2, 0, 6, 8},
            "Techno Underground", new int[]{2, 1, 4, 0, 0, 8, 6},
            "Summer Vibes Festival", new int[]{4, 2, 8, 4, 4, 12, 20},
            "Student Beats Party", new int[]{2, 1, 4, 0, 2, 6, 10}
    );

    private final EventRepository eventRepository;
    private final EquipmentRepository equipmentRepository;
    private final EquipmentService equipmentService;

    public EventEquipmentInitializer(
            EventRepository eventRepository,
            EquipmentRepository equipmentRepository,
            EquipmentService equipmentService
    ) {
        this.eventRepository = eventRepository;
        this.equipmentRepository = equipmentRepository;
        this.equipmentService = equipmentService;
    }

    @Override
    public void run(String... args) {
        List<Equipment> gear = equipmentRepository.findAll();
        if (gear.isEmpty()) {
            return;
        }
        List<Event> updated = eventRepository.findAll().stream()
                .filter(event -> event.getEquipment() == null || event.getEquipment().isEmpty())
                .filter(event -> KITS.containsKey(event.getName()))
                .peek(event -> {
                    int[] qty = KITS.get(event.getName());
                    event.setEquipment(kit(gear, qty[0], qty[1], qty[2], qty[3], qty[4], qty[5], qty[6]));
                })
                .toList();
        if (!updated.isEmpty()) {
            eventRepository.saveAll(updated);
        }
        equipmentService.refreshAvailability();
    }

    public static List<EventEquipmentNeed> kit(
            List<Equipment> gear,
            int cdj,
            int mixer,
            int speakers,
            int subs,
            int mics,
            int lights,
            int cables
    ) {
        List<EventEquipmentNeed> needs = new ArrayList<>();
        add(needs, gear, "Pioneer CDJ-3000", cdj);
        add(needs, gear, "Pioneer DJM-900NXS2 Mixer", mixer);
        add(needs, gear, "QSC K12.2 Active Speaker", speakers);
        add(needs, gear, "RCF SUB 8004-AS", subs);
        add(needs, gear, "Shure SM58 Microphone", mics);
        add(needs, gear, "Moving Head Light", lights);
        add(needs, gear, "XLR Cable Set", cables);
        return needs;
    }

    private static void add(List<EventEquipmentNeed> needs, List<Equipment> gear, String name, int quantity) {
        if (quantity <= 0) {
            return;
        }
        gear.stream()
                .filter(item -> name.equals(item.getName()))
                .findFirst()
                .ifPresent(item -> needs.add(EventEquipmentNeed.builder()
                        .equipmentId(item.getId())
                        .name(item.getName())
                        .quantity(quantity)
                        .build()));
    }
}
