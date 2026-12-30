package com.raveos.reservation.controller;

import com.raveos.common.PageResponse;
import com.raveos.reservation.dto.AdmitRequest;
import com.raveos.reservation.dto.ReservationReceipt;
import com.raveos.reservation.dto.ReservationRequest;
import com.raveos.reservation.dto.ReservationResponse;
import com.raveos.reservation.service.ReservationService;
import com.raveos.security.UserPrincipal;
import com.raveos.ticket.entity.TicketStatus;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reservations")
public class ReservationController {

    private final ReservationService reservations;

    public ReservationController(ReservationService reservations) {
        this.reservations = reservations;
    }

    /** Open to everyone. A signed-in visitor also finds the reservation in their own data. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReservationReceipt reserve(
            @Valid @RequestBody ReservationRequest request,
            @AuthenticationPrincipal UserPrincipal principal,
            HttpServletRequest http
    ) {
        return reservations.reserve(request, http.getRemoteAddr(), principal == null ? null : principal.getId());
    }

    @GetMapping
    public PageResponse<ReservationResponse> list(
            @RequestParam(required = false) String eventId,
            @RequestParam(required = false) TicketStatus status,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        return reservations.find(eventId, status, q, page, size);
    }

    @PostMapping("/{id}/confirm")
    public ReservationResponse confirm(@PathVariable String id) {
        return reservations.confirm(id);
    }

    @PostMapping("/{id}/cancel")
    public ReservationResponse cancel(@PathVariable String id) {
        return reservations.cancel(id);
    }

    @PostMapping("/{id}/admit")
    public ReservationResponse admit(@PathVariable String id, @Valid @RequestBody AdmitRequest request) {
        return reservations.admit(id, request);
    }
}
