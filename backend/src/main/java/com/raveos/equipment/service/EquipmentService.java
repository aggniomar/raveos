package com.raveos.equipment.service;

import com.raveos.activity.service.ActivityService;
import com.raveos.common.ApiException;
import com.raveos.equipment.dto.EquipmentOccupancy;
import com.raveos.equipment.dto.EquipmentRequest;
import com.raveos.equipment.dto.EquipmentResponse;
import com.raveos.equipment.entity.Equipment;
import com.raveos.equipment.entity.EquipmentStatus;
import com.raveos.equipment.repository.EquipmentRepository;
import com.raveos.event.dto.EventEquipmentRequest;
import com.raveos.event.entity.Event;
import com.raveos.event.entity.EventEquipmentNeed;
import com.raveos.event.entity.EventStatus;
import com.raveos.event.repository.EventRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Predicate;

@Service
public class EquipmentService {

    private static final Set<EventStatus> OCCUPYING_STATUSES = Set.of(EventStatus.PLANNED, EventStatus.CONFIRMED);

    private final EquipmentRepository equipmentRepository;
    private final EventRepository eventRepository;
    private final ActivityService activityService;
    private final Clock clock;

    public EquipmentService(
            EquipmentRepository equipmentRepository,
            EventRepository eventRepository,
            ActivityService activityService,
            Clock clock
    ) {
        this.equipmentRepository = equipmentRepository;
        this.eventRepository = eventRepository;
        this.activityService = activityService;
        this.clock = clock;
    }

    public List<EquipmentResponse> findAll(String query, String category, EquipmentStatus status) {
        List<Event> events = eventRepository.findAll();
        return equipmentRepository.findAll().stream()
                .filter(item -> matches(item, query, category, status))
                .map(item -> toResponse(item, events))
                .toList();
    }

    public EquipmentResponse findById(String id) {
        return toResponse(getById(id), eventRepository.findAll());
    }

    public Equipment getById(String id) {
        return equipmentRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Equipment not found"));
    }

    public EquipmentResponse create(EquipmentRequest request) {
        validateQuantities(request);
        Equipment equipment = Equipment.builder()
                .name(request.name().trim())
                .category(request.category().trim())
                .quantity(request.quantity())
                .availableQuantity(request.availableQuantity())
                .status(request.status())
                .description(emptyToNull(request.description()))
                .imageUrl(emptyToNull(request.imageUrl()))
                .build();
        Equipment saved = equipmentRepository.save(equipment);
        activityService.record("EQUIPMENT", "CREATED", "Added equipment \"" + saved.getName() + "\"");
        return findById(saved.getId());
    }

    public EquipmentResponse update(String id, EquipmentRequest request) {
        validateQuantities(request);
        Equipment equipment = getById(id);
        equipment.setName(request.name().trim());
        equipment.setCategory(request.category().trim());
        equipment.setQuantity(request.quantity());
        equipment.setAvailableQuantity(request.availableQuantity());
        equipment.setStatus(request.status());
        equipment.setDescription(emptyToNull(request.description()));
        equipment.setImageUrl(emptyToNull(request.imageUrl()));
        Equipment saved = equipmentRepository.save(equipment);
        activityService.record("EQUIPMENT", "UPDATED", "Updated equipment \"" + saved.getName() + "\"");
        return findById(saved.getId());
    }

    public void delete(String id) {
        Equipment equipment = getById(id);
        boolean inUse = eventRepository.findAll().stream()
                .filter(this::occupiesStock)
                .anyMatch(event -> needsOf(event).stream().anyMatch(need -> id.equals(need.getEquipmentId())));
        if (inUse) {
            throw new ApiException(HttpStatus.CONFLICT, "This equipment is assigned to an upcoming event");
        }
        equipmentRepository.delete(equipment);
        activityService.record("EQUIPMENT", "DELETED", "Deleted equipment \"" + equipment.getName() + "\"");
    }

    public List<EventEquipmentNeed> resolveAndReserve(
            List<EventEquipmentRequest> requests,
            Event schedule,
            String excludeEventId
    ) {
        List<EventEquipmentNeed> needs = mergeRequests(requests);
        if (needs.isEmpty() || schedule.getStatus() == EventStatus.CANCELLED) {
            return needs;
        }
        List<Event> events = eventRepository.findAll();
        for (EventEquipmentNeed need : needs) {
            Equipment item = getById(need.getEquipmentId());
            need.setName(item.getName());
            if (item.getStatus() == EquipmentStatus.MAINTENANCE) {
                throw new ApiException(HttpStatus.CONFLICT, item.getName() + " is in maintenance and cannot be booked");
            }
            int available = availableFor(item, schedule, excludeEventId, events);
            if (need.getQuantity() > available) {
                throw new ApiException(
                        HttpStatus.CONFLICT,
                        item.getName() + " has only " + available + " unit(s) available on " + schedule.getDate()
                );
            }
        }
        return needs;
    }

    public void refreshAvailability() {
        List<Event> events = eventRepository.findAll();
        LocalDateTime now = LocalDateTime.now(clock);
        List<Equipment> updated = new ArrayList<>();
        for (Equipment item : equipmentRepository.findAll()) {
            int reservedToday = reserved(item.getId(), events, event -> occupiesToday(event, now));
            int available = item.getStatus() == EquipmentStatus.MAINTENANCE
                    ? 0
                    : Math.max(0, owned(item) - reservedToday);
            EquipmentStatus nextStatus = item.getStatus() == EquipmentStatus.MAINTENANCE
                    ? EquipmentStatus.MAINTENANCE
                    : reservedToday > 0 ? EquipmentStatus.IN_USE : EquipmentStatus.AVAILABLE;
            if (item.getAvailableQuantity() == null
                    || item.getAvailableQuantity() != available
                    || item.getStatus() != nextStatus) {
                item.setAvailableQuantity(available);
                item.setStatus(nextStatus);
                updated.add(item);
            }
        }
        if (!updated.isEmpty()) {
            equipmentRepository.saveAll(updated);
        }
    }

    private EquipmentResponse toResponse(Equipment equipment, List<Event> events) {
        List<EquipmentOccupancy> occupancies = occupanciesFor(equipment.getId(), events);
        LocalDateTime now = LocalDateTime.now(clock);
        int reservedToday = reserved(equipment.getId(), events, event -> occupiesToday(event, now));
        int available = equipment.getStatus() == EquipmentStatus.MAINTENANCE
                ? 0
                : Math.max(0, owned(equipment) - reservedToday);
        Equipment snapshot = Equipment.builder()
                .id(equipment.getId())
                .name(equipment.getName())
                .category(equipment.getCategory())
                .quantity(owned(equipment))
                .availableQuantity(available)
                .status(equipment.getStatus() == EquipmentStatus.MAINTENANCE
                        ? EquipmentStatus.MAINTENANCE
                        : reservedToday > 0 ? EquipmentStatus.IN_USE : EquipmentStatus.AVAILABLE)
                .description(equipment.getDescription())
                .imageUrl(equipment.getImageUrl())
                .build();
        return EquipmentResponse.from(snapshot, occupancies);
    }

    private List<EquipmentOccupancy> occupanciesFor(String equipmentId, List<Event> events) {
        return events.stream()
                .filter(event -> event.getStatus() != EventStatus.CANCELLED)
                .map(event -> occupancy(equipmentId, event))
                .filter(occupancy -> occupancy != null)
                .sorted(Comparator.comparing(EquipmentOccupancy::startsAt))
                .toList();
    }

    private EquipmentOccupancy occupancy(String equipmentId, Event event) {
        int quantity = needsOf(event).stream()
                .filter(need -> equipmentId.equals(need.getEquipmentId()))
                .mapToInt(need -> need.getQuantity() == null ? 0 : need.getQuantity())
                .sum();
        if (quantity <= 0 || event.getDate() == null) {
            return null;
        }
        return new EquipmentOccupancy(
                event.getId(),
                event.getName(),
                event.startsAt(),
                event.endsAt(),
                quantity,
                event.getStatus() == null ? null : event.getStatus().name()
        );
    }

    private int availableFor(Equipment item, Event schedule, String excludeEventId, List<Event> events) {
        int taken = reserved(item.getId(), events, event ->
                (excludeEventId == null || !excludeEventId.equals(event.getId()))
                        && needsSameEquipmentTime(schedule, event));
        return Math.max(0, owned(item) - taken);
    }

    /** Equipment stays with one event for its whole date, and until that event ends. */
    private boolean needsSameEquipmentTime(Event first, Event second) {
        return first.getDate().equals(second.getDate()) || first.overlaps(second);
    }

    /** Events of today, and last night's event while it is still running. */
    private boolean occupiesToday(Event event, LocalDateTime now) {
        return event.getDate().equals(now.toLocalDate())
                || (!event.startsAt().isAfter(now) && !event.hasEnded(now));
    }

    private int reserved(String equipmentId, List<Event> events, Predicate<Event> sameTime) {
        return events.stream()
                .filter(this::occupiesStock)
                .filter(event -> event.getDate() != null)
                .filter(sameTime)
                .mapToInt(event -> needsOf(event).stream()
                        .filter(need -> equipmentId.equals(need.getEquipmentId()))
                        .mapToInt(need -> need.getQuantity() == null ? 0 : need.getQuantity())
                        .sum())
                .sum();
    }

    private boolean occupiesStock(Event event) {
        return event != null && event.getStatus() != null && OCCUPYING_STATUSES.contains(event.getStatus());
    }

    private List<EventEquipmentNeed> needsOf(Event event) {
        return event.getEquipment() == null ? List.of() : event.getEquipment();
    }

    private List<EventEquipmentNeed> mergeRequests(List<EventEquipmentRequest> requests) {
        if (requests == null || requests.isEmpty()) {
            return List.of();
        }
        Map<String, Integer> merged = new LinkedHashMap<>();
        for (EventEquipmentRequest request : requests) {
            if (request == null || request.equipmentId() == null || request.equipmentId().isBlank()) {
                continue;
            }
            int quantity = request.quantity() == null ? 0 : request.quantity();
            if (quantity <= 0) {
                continue;
            }
            merged.merge(request.equipmentId().trim(), quantity, Integer::sum);
        }
        List<EventEquipmentNeed> needs = new ArrayList<>();
        merged.forEach((id, quantity) -> needs.add(EventEquipmentNeed.builder()
                .equipmentId(id)
                .quantity(quantity)
                .build()));
        return needs;
    }

    private int owned(Equipment item) {
        return item.getQuantity() == null ? 0 : item.getQuantity();
    }

    private void validateQuantities(EquipmentRequest request) {
        if (request.availableQuantity() > request.quantity()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Available quantity cannot exceed total quantity");
        }
    }

    private boolean matches(Equipment item, String query, String category, EquipmentStatus status) {
        if (status != null && item.getStatus() != status) {
            return false;
        }
        if (category != null && !category.isBlank()
                && (item.getCategory() == null || !item.getCategory().equalsIgnoreCase(category.trim()))) {
            return false;
        }
        if (query == null || query.isBlank()) {
            return true;
        }
        String q = query.trim().toLowerCase();
        return (item.getName() != null && item.getName().toLowerCase().contains(q))
                || (item.getCategory() != null && item.getCategory().toLowerCase().contains(q));
    }

    private String emptyToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
