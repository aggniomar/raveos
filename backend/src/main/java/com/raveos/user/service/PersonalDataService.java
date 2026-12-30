package com.raveos.user.service;

import com.raveos.activity.service.ActivityService;
import com.raveos.artist.dto.ArtistResponse;
import com.raveos.artist.repository.ArtistRepository;
import com.raveos.artistapplication.dto.ArtistApplicationResponse;
import com.raveos.artistapplication.repository.ArtistApplicationRepository;
import com.raveos.artistrequest.dto.ArtistBookingRequestResponse;
import com.raveos.artistrequest.repository.ArtistBookingRequestRepository;
import com.raveos.common.ApiException;
import com.raveos.common.RateLimiter;
import com.raveos.security.JwtService;
import com.raveos.ticket.dto.TicketResponse;
import com.raveos.ticket.repository.TicketRepository;
import com.raveos.upload.service.UploadService;
import com.raveos.user.dto.PasswordChangeRequest;
import com.raveos.user.dto.PersonalDataExportResponse;
import com.raveos.user.dto.PersonalProfileRequest;
import com.raveos.user.dto.ProfileUpdateResponse;
import com.raveos.user.dto.UserResponse;
import com.raveos.user.entity.User;
import com.raveos.user.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.HashSet;
import java.util.Set;

@Service
public class PersonalDataService {

    private final UserRepository userRepository;
    private final ArtistBookingRequestRepository artistRequestRepository;
    private final TicketRepository ticketRepository;
    private final ArtistApplicationRepository applicationRepository;
    private final ArtistRepository artistRepository;
    private final UploadService uploadService;
    private final ActivityService activityService;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;
    private final RateLimiter rateLimiter;

    public PersonalDataService(
            UserRepository userRepository,
            ArtistBookingRequestRepository artistRequestRepository,
            TicketRepository ticketRepository,
            ArtistApplicationRepository applicationRepository,
            ArtistRepository artistRepository,
            UploadService uploadService,
            ActivityService activityService,
            JwtService jwtService,
            PasswordEncoder passwordEncoder,
            RateLimiter rateLimiter
    ) {
        this.userRepository = userRepository;
        this.artistRequestRepository = artistRequestRepository;
        this.ticketRepository = ticketRepository;
        this.applicationRepository = applicationRepository;
        this.artistRepository = artistRepository;
        this.uploadService = uploadService;
        this.activityService = activityService;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
        this.rateLimiter = rateLimiter;
    }

    public ProfileUpdateResponse updateProfile(String userId, PersonalProfileRequest request) {
        User user = getUser(userId);
        user.setName(request.name().trim());
        user.setMarketingConsent(request.marketingConsent());
        User saved = userRepository.save(user);
        activityService.record("USER", "UPDATED", "Updated their profile");
        return new ProfileUpdateResponse(
                jwtService.generateToken(saved),
                UserResponse.from(saved)
        );
    }

    /** Ends every other session. The new token keeps this one open. */
    public ProfileUpdateResponse changePassword(String userId, PasswordChangeRequest request) {
        rateLimiter.check("password", userId, 10, Duration.ofMinutes(15));
        User user = getUser(userId);
        if (!passwordEncoder.matches(request.currentPassword(), user.getPassword())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Your current password is not correct");
        }
        user.setPassword(passwordEncoder.encode(request.newPassword()));
        user.endSessions();
        User saved = userRepository.save(user);
        activityService.record("USER", "UPDATED", "Changed their password");
        return new ProfileUpdateResponse(jwtService.generateToken(saved), UserResponse.from(saved));
    }

    public PersonalDataExportResponse export(String userId) {
        User user = getUser(userId);
        return new PersonalDataExportResponse(
                Instant.now(),
                UserResponse.from(user),
                artistRequestRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                        .map(ArtistBookingRequestResponse::from)
                        .toList(),
                ticketRepository.findByUserId(userId).stream()
                        .map(TicketResponse::from)
                        .toList(),
                applicationRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                        .map(ArtistApplicationResponse::forApplicant)
                        .toList(),
                artistRepository.findByUserId(userId).map(ArtistResponse::from).orElse(null)
        );
    }

    /**
     * Removes everything that identifies a person, just before their account is deleted. The
     * pictures go first: if the storage refuses, nothing else has changed and it can be tried again.
     */
    public void erase(User user) {
        String userId = user.getId();
        var applications = applicationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        var listing = artistRepository.findByUserId(userId);

        Set<String> pictures = new HashSet<>();
        Set<String> names = new HashSet<>();
        names.add(user.getName());
        applications.forEach(application -> {
            pictures.add(application.getImageUrl());
            names.add(application.getUserName());
            names.add(application.getStageName());
        });
        listing.ifPresent(artist -> {
            pictures.add(artist.getImageUrl());
            names.add(artist.getName());
            names.add(artist.getStageName());
        });
        names.removeIf(name -> name == null || name.isBlank());
        pictures.forEach(picture -> uploadService.deleteUnused(picture, userId));

        var requests = artistRequestRepository.findByUserIdOrderByCreatedAtDesc(userId);
        requests.forEach(request -> {
            request.setUserId(null);
            request.setCustomerName("Deleted user");
            request.setContactEmail(null);
            request.setLocation("Removed");
            request.setDescription("[Removed at the user's request]");
            request.setManagerMessage(null);
        });
        artistRequestRepository.saveAll(requests);

        var tickets = ticketRepository.findByUserId(userId);
        tickets.forEach(ticket -> {
            ticket.setUserId(null);
            ticket.setCustomerName("Deleted customer");
            ticket.setCustomerEmail(null);
        });
        ticketRepository.saveAll(tickets);

        var decisions = applicationRepository.findByDecidedBy(user.getEmail());
        decisions.forEach(application -> application.setDecidedBy(null));
        applicationRepository.saveAll(decisions);

        activityService.forget(userId, names);
        applicationRepository.deleteAll(applications);
        listing.ifPresent(artistRepository::delete);
    }

    public UserResponse requestDeletion(String userId) {
        User user = getUser(userId);
        if (user.getDeletionRequestedAt() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "Account deletion has already been requested");
        }
        user.setDeletionRequestedAt(Instant.now());
        User saved = userRepository.save(user);
        activityService.record("USER", "UPDATED", "Asked for their account to be deleted");
        return UserResponse.from(saved);
    }

    public UserResponse cancelDeletion(String userId) {
        User user = getUser(userId);
        user.setDeletionRequestedAt(null);
        User saved = userRepository.save(user);
        activityService.record("USER", "UPDATED", "Cancelled their account deletion request");
        return UserResponse.from(saved);
    }

    private User getUser(String userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
    }
}
