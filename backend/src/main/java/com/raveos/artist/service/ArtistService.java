package com.raveos.artist.service;

import com.raveos.activity.service.ActivityService;
import com.raveos.artist.dto.ArtistProfileUpdateRequest;
import com.raveos.artist.dto.ArtistPublicResponse;
import com.raveos.artist.dto.ArtistRequest;
import com.raveos.artist.dto.ArtistResponse;
import com.raveos.artist.entity.Artist;
import com.raveos.artist.entity.ArtistStatus;
import com.raveos.artist.repository.ArtistRepository;
import com.raveos.common.ApiException;
import com.raveos.security.UserPrincipal;
import com.raveos.upload.service.UploadService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class ArtistService {

    private static final Logger log = LoggerFactory.getLogger(ArtistService.class);

    private final ArtistRepository artistRepository;
    private final ActivityService activityService;
    private final UploadService uploadService;

    public ArtistService(
            ArtistRepository artistRepository,
            ActivityService activityService,
            UploadService uploadService
    ) {
        this.artistRepository = artistRepository;
        this.activityService = activityService;
        this.uploadService = uploadService;
    }

    public List<ArtistResponse> findAll(String query, String genre, ArtistStatus status) {
        List<Artist> artists = artistRepository.findAll();
        return artists.stream()
                .filter(artist -> matches(artist, query, genre, status))
                .map(ArtistResponse::from)
                .toList();
    }

    public ArtistResponse findById(String id) {
        return ArtistResponse.from(getById(id));
    }

    /** Several artists in one read. The ones that no longer exist are left out. */
    public Map<String, ArtistResponse> byIds(Collection<String> ids) {
        return artistRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Artist::getId, ArtistResponse::from));
    }

    public List<ArtistPublicResponse> findAvailableForBooking() {
        return artistRepository.findAll().stream()
                .filter(artist -> artist.getStatus() == ArtistStatus.AVAILABLE)
                .map(ArtistPublicResponse::from)
                .toList();
    }

    public Artist getById(String id) {
        return artistRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Artist not found"));
    }

    public ArtistResponse findMine(UserPrincipal principal) {
        return ArtistResponse.from(getByUserId(principal.getId()));
    }

    public ArtistResponse updateMine(UserPrincipal principal, ArtistProfileUpdateRequest request) {
        Artist artist = getByUserId(principal.getId());
        String oldPicture = artist.getImageUrl();
        applyProfile(artist, request);
        Artist saved = artistRepository.save(artist);
        deletePicture(oldPicture);
        activityService.record("ARTIST", "UPDATED", "Artist \"" + displayName(saved) + "\" updated their booking profile");
        return ArtistResponse.from(saved);
    }

    public ArtistResponse createMine(UserPrincipal principal, ArtistProfileUpdateRequest request) {
        if (artistRepository.findByUserId(principal.getId()).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "You already have a booking listing. Update or delete it first.");
        }
        var account = principal.getUser();
        Artist artist = Artist.builder()
                .userId(principal.getId())
                .name(account.getName())
                .email(account.getEmail())
                .createdAt(Instant.now())
                .build();
        applyProfile(artist, request);
        Artist saved = artistRepository.save(artist);
        activityService.record("ARTIST", "CREATED", "Artist \"" + displayName(saved) + "\" published their booking listing");
        return ArtistResponse.from(saved);
    }

    public void deleteMine(UserPrincipal principal) {
        Artist artist = getByUserId(principal.getId());
        artistRepository.delete(artist);
        deletePicture(artist.getImageUrl());
        activityService.record("ARTIST", "DELETED", "Artist \"" + displayName(artist) + "\" removed their booking listing");
    }

    private void applyProfile(Artist artist, ArtistProfileUpdateRequest request) {
        artist.setStageName(request.stageName().trim());
        artist.setGenre(request.genre().trim());
        artist.setPhone(emptyToNull(request.phone()));
        artist.setDescription(emptyToNull(request.description()));
        artist.setImageUrl(emptyToNull(request.imageUrl()));
        artist.setBookingPrice(request.bookingPrice());
        artist.setStatus(request.status());
    }

    public ArtistResponse create(ArtistRequest request) {
        Artist artist = Artist.builder()
                .name(request.name().trim())
                .stageName(emptyToNull(request.stageName()))
                .genre(request.genre().trim())
                .email(emptyToNull(request.email()))
                .phone(emptyToNull(request.phone()))
                .description(emptyToNull(request.description()))
                .imageUrl(emptyToNull(request.imageUrl()))
                .bookingPrice(request.bookingPrice())
                .status(request.status())
                .createdAt(Instant.now())
                .build();
        Artist saved = artistRepository.save(artist);
        activityService.record("ARTIST", "CREATED", "Added artist \"" + displayName(saved) + "\"");
        return ArtistResponse.from(saved);
    }

    public ArtistResponse update(String id, ArtistRequest request) {
        Artist artist = getById(id);
        String oldPicture = artist.getImageUrl();
        artist.setName(request.name().trim());
        artist.setStageName(emptyToNull(request.stageName()));
        artist.setGenre(request.genre().trim());
        artist.setEmail(emptyToNull(request.email()));
        artist.setPhone(emptyToNull(request.phone()));
        artist.setDescription(emptyToNull(request.description()));
        artist.setImageUrl(emptyToNull(request.imageUrl()));
        artist.setBookingPrice(request.bookingPrice());
        artist.setStatus(request.status());
        Artist saved = artistRepository.save(artist);
        deletePicture(oldPicture);
        activityService.record("ARTIST", "UPDATED", "Updated artist \"" + displayName(saved) + "\"");
        return ArtistResponse.from(saved);
    }

    public void delete(String id) {
        Artist artist = getById(id);
        artistRepository.delete(artist);
        deletePicture(artist.getImageUrl());
        activityService.record("ARTIST", "DELETED", "Deleted artist \"" + displayName(artist) + "\"");
    }

    /** The change is already saved, so a storage problem must not turn it into an error. */
    private void deletePicture(String url) {
        try {
            uploadService.deleteUnused(url, null);
        } catch (RuntimeException ex) {
            log.warn("Could not delete an old picture: {}", ex.getClass().getName());
        }
    }

    private Artist getByUserId(String userId) {
        return artistRepository.findByUserId(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No artist profile is linked to your account"));
    }

    private String displayName(Artist artist) {
        return artist.getStageName() == null || artist.getStageName().isBlank()
                ? artist.getName()
                : artist.getStageName();
    }

    private boolean matches(Artist artist, String query, String genre, ArtistStatus status) {
        if (status != null && artist.getStatus() != status) {
            return false;
        }
        if (genre != null && !genre.isBlank() && (artist.getGenre() == null
                || !artist.getGenre().equalsIgnoreCase(genre.trim()))) {
            return false;
        }
        if (query == null || query.isBlank()) {
            return true;
        }
        String q = query.trim().toLowerCase();
        return contains(artist.getName(), q)
                || contains(artist.getStageName(), q)
                || contains(artist.getGenre(), q);
    }

    private boolean contains(String value, String query) {
        return value != null && value.toLowerCase().contains(query);
    }

    private String emptyToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
