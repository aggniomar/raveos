package com.raveos.ticket.controller;

import com.raveos.common.PageResponse;
import com.raveos.security.UserPrincipal;
import com.raveos.ticket.dto.PublicTicketRequest;
import com.raveos.ticket.dto.TicketRequest;
import com.raveos.ticket.dto.TicketResponse;
import com.raveos.ticket.dto.TicketStatsResponse;
import com.raveos.ticket.entity.TicketStatus;
import com.raveos.ticket.service.TicketService;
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
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/tickets")
public class TicketController {

    private final TicketService ticketService;

    public TicketController(TicketService ticketService) {
        this.ticketService = ticketService;
    }

    @GetMapping
    public PageResponse<TicketResponse> list(
            @RequestParam(required = false) String eventId,
            @RequestParam(required = false) TicketStatus status,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        return ticketService.find(eventId, status, q, page, size);
    }

    @GetMapping("/stats")
    public TicketStatsResponse stats() {
        return ticketService.stats();
    }

    @GetMapping("/{id}")
    public TicketResponse get(@PathVariable String id) {
        return ticketService.findById(id);
    }

    @PostMapping("/public")
    @ResponseStatus(HttpStatus.CREATED)
    public TicketResponse bookPublic(
            @Valid @RequestBody PublicTicketRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ticketService.bookPublic(request, principal);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TicketResponse create(@Valid @RequestBody TicketRequest request) {
        return ticketService.create(request);
    }

    @PutMapping("/{id}")
    public TicketResponse update(@PathVariable String id, @Valid @RequestBody TicketRequest request) {
        return ticketService.update(id, request);
    }

    @DeleteMapping("/{id}")
    public TicketResponse cancel(@PathVariable String id) {
        return ticketService.cancel(id);
    }
}
