package com.raveos.event.dto;

import com.raveos.event.entity.EventStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public record EventRequest(
        @NotBlank @Size(min = 2, max = 120) String name,
        @Size(max = 1000) String description,
        @NotBlank @Size(max = 160) String location,
        @NotNull LocalDate date,
        @NotNull LocalTime startTime,
        @NotNull LocalTime endTime,
        @NotNull EventStatus status,
        @NotNull @Min(1) Integer capacity,
        @Min(0) Integer expectedAttendance,
        @Min(0) Integer actualAttendance,
        @Size(max = 80) String theme,
        @Size(max = 120) String artistName,
        @Size(max = 2000) String rules,
        List<@Size(max = 400) String> imageUrls,
        @Valid List<EventEquipmentRequest> equipment,
        @jakarta.validation.constraints.DecimalMin("0.0") BigDecimal earlyBirdPrice,
        @jakarta.validation.constraints.DecimalMin("0.0") BigDecimal standardPrice,
        @jakarta.validation.constraints.DecimalMin("0.0") BigDecimal vipPrice
) {
}
