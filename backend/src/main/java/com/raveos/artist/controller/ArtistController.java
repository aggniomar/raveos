package com.raveos.artist.controller;

import com.raveos.artist.dto.ArtistProfileUpdateRequest;
import com.raveos.artist.dto.ArtistPublicResponse;
import com.raveos.artist.dto.ArtistRequest;
import com.raveos.artist.dto.ArtistResponse;
import com.raveos.artist.entity.ArtistStatus;
import com.raveos.artist.service.ArtistService;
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
@RequestMapping("/api/artists")
public class ArtistController {

    private final ArtistService artistService;

    public ArtistController(ArtistService artistService) {
        this.artistService = artistService;
    }

    @GetMapping
    public List<ArtistResponse> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String genre,
            @RequestParam(required = false) ArtistStatus status
    ) {
        return artistService.findAll(q, genre, status);
    }

    @GetMapping("/available")
    public List<ArtistPublicResponse> available() {
        return artistService.findAvailableForBooking();
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('ARTIST')")
    public ArtistResponse mine(@AuthenticationPrincipal UserPrincipal principal) {
        return artistService.findMine(principal);
    }

    @PostMapping("/me")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ARTIST')")
    public ArtistResponse createMine(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ArtistProfileUpdateRequest request
    ) {
        return artistService.createMine(principal, request);
    }

    @PutMapping("/me")
    @PreAuthorize("hasRole('ARTIST')")
    public ArtistResponse updateMine(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ArtistProfileUpdateRequest request
    ) {
        return artistService.updateMine(principal, request);
    }

    @DeleteMapping("/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ARTIST')")
    public void deleteMine(@AuthenticationPrincipal UserPrincipal principal) {
        artistService.deleteMine(principal);
    }

    @GetMapping("/{id}")
    public ArtistResponse get(@PathVariable String id) {
        return artistService.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ArtistResponse create(@Valid @RequestBody ArtistRequest request) {
        return artistService.create(request);
    }

    @PutMapping("/{id}")
    public ArtistResponse update(@PathVariable String id, @Valid @RequestBody ArtistRequest request) {
        return artistService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id) {
        artistService.delete(id);
    }
}
