package com.raveos.artistapplication.service;

import com.raveos.activity.service.ActivityService;
import com.raveos.artist.entity.Artist;
import com.raveos.artist.entity.ArtistStatus;
import com.raveos.artist.repository.ArtistRepository;
import com.raveos.artistapplication.dto.ArtistApplicationCreate;
import com.raveos.artistapplication.dto.ArtistApplicationDecisionRequest;
import com.raveos.artistapplication.dto.ArtistApplicationResponse;
import com.raveos.artistapplication.entity.ArtistApplication;
import com.raveos.artistapplication.entity.ArtistApplicationStatus;
import com.raveos.artistapplication.repository.ArtistApplicationRepository;
import com.raveos.common.ApiException;
import com.raveos.security.UserPrincipal;
import com.raveos.user.entity.Role;
import com.raveos.user.entity.User;
import com.raveos.user.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
public class ArtistApplicationService {

    private final ArtistApplicationRepository applicationRepository;
    private final ArtistRepository artistRepository;
    private final UserRepository userRepository;
    private final ActivityService activityService;

    public ArtistApplicationService(
            ArtistApplicationRepository applicationRepository,
            ArtistRepository artistRepository,
            UserRepository userRepository,
            ActivityService activityService
    ) {
        this.applicationRepository = applicationRepository;
        this.artistRepository = artistRepository;
        this.userRepository = userRepository;
        this.activityService = activityService;
    }

    public ArtistApplicationResponse create(ArtistApplicationCreate input, UserPrincipal principal) {
        User user = principal.getUser();
        if (user.getRole() != Role.USER) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only customer accounts can apply to become an artist");
        }
        if (applicationRepository.existsByUserIdAndStatus(user.getId(), ArtistApplicationStatus.PENDING)) {
            throw new ApiException(HttpStatus.CONFLICT, "You already have a pending artist application");
        }
        if (artistRepository.findByUserId(user.getId()).isPresent() || user.getRole() == Role.ARTIST) {
            throw new ApiException(HttpStatus.CONFLICT, "You are already registered as an artist");
        }

        ArtistApplication application = ArtistApplication.builder()
                .userId(user.getId())
                .userName(user.getName())
                .userEmail(user.getEmail())
                .stageName(input.stageName().trim())
                .genre(input.genre().trim())
                .phone(emptyToNull(input.phone()))
                .description(input.description().trim())
                .imageUrl(emptyToNull(input.imageUrl()))
                .bookingPrice(input.bookingPrice())
                .acceptedRules(input.acceptedRules())
                .status(ArtistApplicationStatus.PENDING)
                .createdAt(Instant.now())
                .build();

        ArtistApplication saved = applicationRepository.save(application);
        activityService.record(
                "ARTIST_APPLICATION",
                "CREATED",
                "Artist application from \"" + saved.getUserName() + "\" (" + saved.getStageName() + ")"
        );
        return ArtistApplicationResponse.from(saved);
    }

    public List<ArtistApplicationResponse> findMine(String userId) {
        return applicationRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(ArtistApplicationResponse::from)
                .toList();
    }

    public List<ArtistApplicationResponse> findAll(ArtistApplicationStatus status) {
        List<ArtistApplication> applications = status == null
                ? applicationRepository.findAllByOrderByCreatedAtDesc()
                : applicationRepository.findByStatusOrderByCreatedAtDesc(status);
        return applications.stream().map(ArtistApplicationResponse::from).toList();
    }

    public ArtistApplicationResponse approve(String id, ArtistApplicationDecisionRequest input, UserPrincipal principal) {
        ArtistApplication application = getPending(id);
        User user = userRepository.findById(application.getUserId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Applicant account not found"));

        if (user.getRole() != Role.USER) {
            throw new ApiException(HttpStatus.CONFLICT, "This account can no longer be promoted to artist");
        }
        if (artistRepository.findByUserId(user.getId()).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "This account already has an artist profile");
        }

        user.setRole(Role.ARTIST);
        userRepository.save(user);

        Artist artist = Artist.builder()
                .userId(user.getId())
                .name(user.getName())
                .stageName(application.getStageName())
                .genre(application.getGenre())
                .email(user.getEmail())
                .phone(application.getPhone())
                .description(application.getDescription())
                .imageUrl(application.getImageUrl())
                .bookingPrice(application.getBookingPrice())
                .status(ArtistStatus.AVAILABLE)
                .createdAt(Instant.now())
                .build();
        artistRepository.save(artist);

        application.setStatus(ArtistApplicationStatus.APPROVED);
        application.setManagerMessage(emptyToNull(input == null ? null : input.message()));
        application.setDecidedBy(principal.getUsername());
        application.setDecidedAt(Instant.now());
        ArtistApplication saved = applicationRepository.save(application);

        activityService.record(
                "ARTIST_APPLICATION",
                "APPROVED",
                "Approved artist application for \"" + saved.getStageName() + "\" — now AVAILABLE in the roster"
        );
        return ArtistApplicationResponse.from(saved);
    }

    public ArtistApplicationResponse decline(String id, ArtistApplicationDecisionRequest input, UserPrincipal principal) {
        ArtistApplication application = getPending(id);
        application.setStatus(ArtistApplicationStatus.DECLINED);
        application.setManagerMessage(emptyToNull(input == null ? null : input.message()));
        application.setDecidedBy(principal.getUsername());
        application.setDecidedAt(Instant.now());
        ArtistApplication saved = applicationRepository.save(application);
        activityService.record(
                "ARTIST_APPLICATION",
                "DECLINED",
                "Declined artist application from \"" + saved.getUserName() + "\""
        );
        return ArtistApplicationResponse.from(saved);
    }

    private ArtistApplication getPending(String id) {
        ArtistApplication application = applicationRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Artist application not found"));
        if (application.getStatus() != ArtistApplicationStatus.PENDING) {
            throw new ApiException(HttpStatus.CONFLICT, "This application has already been decided");
        }
        return application;
    }

    private String emptyToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
