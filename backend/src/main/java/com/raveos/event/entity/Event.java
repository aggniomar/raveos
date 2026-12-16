package com.raveos.event.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "events")
public class Event {

    @Id
    private String id;

    private String name;
    private String description;
    private String location;
    private LocalDate date;
    private LocalTime startTime;
    private LocalTime endTime;
    private EventStatus status;
    private Integer capacity;
    private Integer expectedAttendance;
    private Integer actualAttendance;
    private String theme;
    private String artistName;
    private String rules;
    private List<String> imageUrls;
    private List<EventEquipmentNeed> equipment;
    private BigDecimal earlyBirdPrice;
    private BigDecimal standardPrice;
    private BigDecimal vipPrice;
    private Instant createdAt;
    private Instant updatedAt;
}
