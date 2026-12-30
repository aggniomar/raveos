package com.raveos.artistrequest.controller;

import com.raveos.artistrequest.dto.ArtistBookingDecisionRequest;
import com.raveos.artistrequest.dto.ArtistBookingRequestCreate;
import com.raveos.artistrequest.dto.ArtistBookingRequestResponse;
import com.raveos.artistrequest.dto.ArtistBookingUpdateRequest;
import com.raveos.artistrequest.entity.ArtistBookingRequestStatus;
import com.raveos.artistrequest.service.ArtistBookingRequestService;
import com.raveos.common.PageResponse;
import com.raveos.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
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
@RequestMapping("/api/artist-booking-requests")
public class ArtistBookingRequestController {

    private final ArtistBookingRequestService service;

    public ArtistBookingRequestController(ArtistBookingRequestService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'ARTIST', 'USER')")
    public ArtistBookingRequestResponse create(
            @Valid @RequestBody ArtistBookingRequestCreate request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return service.create(request, principal);
    }

    @GetMapping("/mine")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'ARTIST', 'USER')")
    public List<ArtistBookingRequestResponse> mine(@AuthenticationPrincipal UserPrincipal principal) {
        return service.findMine(principal.getId());
    }

    @GetMapping("/inbox")
    @PreAuthorize("hasRole('ARTIST')")
    public PageResponse<ArtistBookingRequestResponse> inbox(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        return service.findForArtistAccount(principal, page, size);
    }

    @PostMapping("/notifications/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('USER', 'ARTIST')")
    public void markNotificationsRead(@AuthenticationPrincipal UserPrincipal principal) {
        service.markNotificationsRead(principal.getId());
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public PageResponse<ArtistBookingRequestResponse> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        return service.findAll(page, size);
    }

    @PostMapping("/{id}/confirm")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'ARTIST')")
    public ArtistBookingRequestResponse confirm(
            @PathVariable String id,
            @Valid @RequestBody ArtistBookingDecisionRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return service.decide(id, ArtistBookingRequestStatus.CONFIRMED, request, principal);
    }

    @PostMapping("/{id}/decline")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'ARTIST')")
    public ArtistBookingRequestResponse decline(
            @PathVariable String id,
            @Valid @RequestBody ArtistBookingDecisionRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return service.decide(id, ArtistBookingRequestStatus.DECLINED, request, principal);
    }

    @PutMapping("/{id}/reply")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'ARTIST')")
    public ArtistBookingRequestResponse updateReply(
            @PathVariable String id,
            @Valid @RequestBody ArtistBookingUpdateRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return service.updateReply(id, request, principal);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'ARTIST')")
    public void delete(
            @PathVariable String id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        service.delete(id, principal);
    }
}
