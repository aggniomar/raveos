package com.raveos.event.controller;

import com.raveos.event.dto.EventRequest;
import com.raveos.event.dto.EventResponse;
import com.raveos.event.dto.PublicEventResponse;
import com.raveos.event.entity.EventStatus;
import com.raveos.event.service.EventService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/events")
public class EventController {

    private final EventService eventService;

    public EventController(EventService eventService) {
        this.eventService = eventService;
    }

    @GetMapping
    public List<EventResponse> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) EventStatus status
    ) {
        return eventService.findAll(q, status);
    }

    @GetMapping("/public")
    public List<PublicEventResponse> publicEvents() {
        return eventService.publicUpcoming();
    }

    @GetMapping("/public/{id}")
    public PublicEventResponse publicEvent(@PathVariable String id) {
        return eventService.publicById(id);
    }

    @GetMapping("/{id}")
    public EventResponse get(@PathVariable String id) {
        return eventService.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EventResponse create(@Valid @RequestBody EventRequest request) {
        return eventService.create(request);
    }

    @PutMapping("/{id}")
    public EventResponse update(@PathVariable String id, @Valid @RequestBody EventRequest request) {
        return eventService.update(id, request);
    }

    @PostMapping("/{id}/cancel")
    public EventResponse cancel(@PathVariable String id) {
        return eventService.cancel(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id) {
        eventService.delete(id);
    }
}
