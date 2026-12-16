package com.raveos.artistapplication.controller;

import com.raveos.artistapplication.dto.ArtistApplicationCreate;
import com.raveos.artistapplication.dto.ArtistApplicationDecisionRequest;
import com.raveos.artistapplication.dto.ArtistApplicationResponse;
import com.raveos.artistapplication.entity.ArtistApplicationStatus;
import com.raveos.artistapplication.service.ArtistApplicationService;
import com.raveos.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/artist-applications")
public class ArtistApplicationController {

    private final ArtistApplicationService service;

    public ArtistApplicationController(ArtistApplicationService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('USER')")
    public ArtistApplicationResponse create(
            @Valid @RequestBody ArtistApplicationCreate request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return service.create(request, principal);
    }

    @GetMapping("/mine")
    @PreAuthorize("hasAnyRole('USER', 'ARTIST')")
    public List<ArtistApplicationResponse> mine(@AuthenticationPrincipal UserPrincipal principal) {
        return service.findMine(principal.getId());
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public List<ArtistApplicationResponse> list(
            @RequestParam(required = false) ArtistApplicationStatus status
    ) {
        return service.findAll(status);
    }

    @PostMapping("/{id}/approve")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ArtistApplicationResponse approve(
            @PathVariable String id,
            @RequestBody(required = false) ArtistApplicationDecisionRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return service.approve(id, request == null ? new ArtistApplicationDecisionRequest("") : request, principal);
    }

    @PostMapping("/{id}/decline")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ArtistApplicationResponse decline(
            @PathVariable String id,
            @RequestBody(required = false) ArtistApplicationDecisionRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return service.decline(id, request == null ? new ArtistApplicationDecisionRequest("") : request, principal);
    }
}
