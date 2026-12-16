package com.raveos.event.repository;

import com.raveos.event.entity.Event;
import com.raveos.event.entity.EventStatus;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.time.LocalDate;
import java.util.List;

public interface EventRepository extends MongoRepository<Event, String> {

    List<Event> findByStatus(EventStatus status);

    List<Event> findByNameContainingIgnoreCase(String name);

    List<Event> findByDateGreaterThanEqualAndStatusNotOrderByDateAsc(LocalDate date, EventStatus status);

    long countByStatus(EventStatus status);

    long countByDateGreaterThanEqualAndStatusNot(LocalDate date, EventStatus status);
}
