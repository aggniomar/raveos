package com.raveos.artistrequest.service;

import com.raveos.activity.service.ActivityService;
import com.raveos.artist.entity.Artist;
import com.raveos.artist.entity.ArtistStatus;
import com.raveos.artist.repository.ArtistRepository;
import com.raveos.artist.service.ArtistService;
import com.raveos.artistrequest.dto.ArtistBookingDecisionRequest;
import com.raveos.artistrequest.dto.ArtistBookingRequestCreate;
import com.raveos.artistrequest.dto.ArtistBookingRequestResponse;
import com.raveos.artistrequest.dto.ArtistBookingUpdateRequest;
import com.raveos.artistrequest.entity.ArtistBookingRequest;
import com.raveos.artistrequest.entity.ArtistBookingRequestStatus;
import com.raveos.artistrequest.repository.ArtistBookingRequestRepository;
import com.raveos.common.ApiException;
import com.raveos.common.PageResponse;
import com.raveos.common.RateLimiter;
import com.raveos.common.References;
import com.raveos.common.WhatsApp;
import com.raveos.security.UserPrincipal;
import com.raveos.user.entity.Role;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

@Service
public class ArtistBookingRequestService {

    private final ArtistBookingRequestRepository repository;
    private final ArtistService artistService;
    private final ArtistRepository artistRepository;
    private final ActivityService activityService;
    private final RateLimiter limits;
    private final WhatsApp whatsApp;

    public ArtistBookingRequestService(
            ArtistBookingRequestRepository repository,
            ArtistService artistService,
            ArtistRepository artistRepository,
            ActivityService activityService,
            RateLimiter limits,
            WhatsApp whatsApp
    ) {
        this.repository = repository;
        this.artistService = artistService;
        this.artistRepository = artistRepository;
        this.activityService = activityService;
        this.limits = limits;
        this.whatsApp = whatsApp;
    }

    public ArtistBookingRequestResponse create(ArtistBookingRequestCreate input, UserPrincipal principal) {
        Artist artist = artistService.getById(input.artistId());
        if (artist.getStatus() != ArtistStatus.AVAILABLE) {
            throw new ApiException(HttpStatus.CONFLICT, "This artist is not currently available for booking");
        }
        if (principal.getRole() == Role.ARTIST) {
            artistRepository.findByUserId(principal.getId()).ifPresent(own -> {
                if (own.getId().equals(artist.getId())) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "You cannot request a booking of yourself");
                }
            });
        }

        limits.check("artist-request", principal.getId(), 10, Duration.ofDays(1));

        Instant now = Instant.now();
        ArtistBookingRequest request = ArtistBookingRequest.builder()
                .userId(principal.getId())
                .customerName(principal.getUser().getName())
                .contactEmail(input.contactEmail().trim().toLowerCase())
                .artistId(artist.getId())
                .artistName(displayName(artist))
                .quotedPrice(artist.getBookingPrice() == null ? BigDecimal.ZERO : artist.getBookingPrice())
                .eventType(input.eventType().trim())
                .eventDate(input.eventDate())
                .location(input.location().trim())
                .expectedGuests(input.expectedGuests())
                .description(input.description().trim())
                .status(ArtistBookingRequestStatus.PENDING)
                .notificationRead(true)
                .createdAt(now)
                .updatedAt(now)
                .build();

        ArtistBookingRequest saved = saveWithReference(request);
        activityService.record(
                "ARTIST_REQUEST",
                "CREATED",
                "New customer request for \"" + saved.getArtistName() + "\""
        );
        return forTheCustomer(saved);
    }

    private ArtistBookingRequest saveWithReference(ArtistBookingRequest request) {
        for (int attempt = 0; attempt < 5; attempt++) {
            request.setReference(References.random("RA-"));
            try {
                return repository.insert(request);
            } catch (DuplicateKeyException ex) {
                // The reference is taken: try another one.
            }
        }
        throw new IllegalStateException("No free reference found");
    }

    /** With the WhatsApp link, while the team has not answered. */
    private ArtistBookingRequestResponse forTheCustomer(ArtistBookingRequest request) {
        boolean waiting = request.getStatus() == ArtistBookingRequestStatus.PENDING && request.getReference() != null;
        return ArtistBookingRequestResponse.from(request,
                waiting ? whatsApp.link(ArtistRequestMessage.of(request)) : null);
    }

    public List<ArtistBookingRequestResponse> findMine(String userId) {
        return repository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::forTheCustomer)
                .toList();
    }

    public PageResponse<ArtistBookingRequestResponse> findAll(int page, int size) {
        return PageResponse.from(repository.findAll(PageResponse.newestFirst(page, size)),
                ArtistBookingRequestResponse::from);
    }

    public PageResponse<ArtistBookingRequestResponse> findForArtistAccount(
            UserPrincipal principal, int page, int size) {
        Artist artist = requireLinkedArtist(principal);
        return PageResponse.from(repository.findByArtistId(artist.getId(), PageResponse.newestFirst(page, size)),
                ArtistBookingRequestResponse::from);
    }

    public ArtistBookingRequestResponse decide(
            String id,
            ArtistBookingRequestStatus status,
            ArtistBookingDecisionRequest input,
            UserPrincipal principal
    ) {
        ArtistBookingRequest request = getById(id);
        assertCanManage(request, principal);
        if (request.getStatus() != ArtistBookingRequestStatus.PENDING) {
            throw new ApiException(HttpStatus.CONFLICT, "This request has already been decided");
        }

        request.setStatus(status);
        request.setManagerMessage(emptyToNull(input.message()));
        request.setNotificationRead(false);
        request.setUpdatedAt(Instant.now());
        ArtistBookingRequest saved = repository.save(request);
        activityService.record(
                "ARTIST_REQUEST",
                status.name(),
                status.name().charAt(0) + status.name().substring(1).toLowerCase()
                        + " customer request for \"" + saved.getArtistName() + "\""
        );
        return ArtistBookingRequestResponse.from(saved);
    }

    public ArtistBookingRequestResponse updateReply(
            String id,
            ArtistBookingUpdateRequest input,
            UserPrincipal principal
    ) {
        ArtistBookingRequest request = getById(id);
        assertCanManage(request, principal);
        request.setManagerMessage(emptyToNull(input.message()));
        if (request.getStatus() != ArtistBookingRequestStatus.PENDING) {
            request.setNotificationRead(false);
        }
        request.setUpdatedAt(Instant.now());
        ArtistBookingRequest saved = repository.save(request);
        activityService.record(
                "ARTIST_REQUEST",
                "UPDATED",
                "Updated reply on customer request for \"" + saved.getArtistName() + "\""
        );
        return ArtistBookingRequestResponse.from(saved);
    }

    public void markNotificationsRead(String userId) {
        List<ArtistBookingRequest> requests = repository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .filter(request -> request.getStatus() != ArtistBookingRequestStatus.PENDING)
                .filter(request -> !request.isNotificationRead())
                .toList();
        requests.forEach(request -> request.setNotificationRead(true));
        if (!requests.isEmpty()) {
            repository.saveAll(requests);
        }
    }

    public void delete(String id, UserPrincipal principal) {
        ArtistBookingRequest request = getById(id);
        assertCanManage(request, principal);
        if (principal.getRole() == Role.ARTIST && request.getStatus() == ArtistBookingRequestStatus.CONFIRMED) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "Confirmed bookings cannot be deleted by the artist. Decline pending ones or update your reply instead."
            );
        }
        repository.delete(request);
        activityService.record(
                "ARTIST_REQUEST",
                "DELETED",
                "Deleted customer request for \"" + request.getArtistName() + "\""
        );
    }

    private void assertCanManage(ArtistBookingRequest request, UserPrincipal principal) {
        Role role = principal.getRole();
        if (role == Role.ADMIN || role == Role.MANAGER || role == Role.STAFF) {
            return;
        }
        if (role == Role.ARTIST) {
            Artist artist = requireLinkedArtist(principal);
            if (artist.getId().equals(request.getArtistId())) {
                return;
            }
        }
        throw new ApiException(HttpStatus.FORBIDDEN, "You can only manage requests for your own artist listing");
    }

    private Artist requireLinkedArtist(UserPrincipal principal) {
        return artistRepository.findByUserId(principal.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No artist profile is linked to your account"));
    }

    private ArtistBookingRequest getById(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Artist booking request not found"));
    }

    private String displayName(Artist artist) {
        return artist.getStageName() == null || artist.getStageName().isBlank()
                ? artist.getName()
                : artist.getStageName();
    }

    private String emptyToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
