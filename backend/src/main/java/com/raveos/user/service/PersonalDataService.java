package com.raveos.user.service;

import com.raveos.activity.service.ActivityService;
import com.raveos.artistrequest.dto.ArtistBookingRequestResponse;
import com.raveos.artistrequest.repository.ArtistBookingRequestRepository;
import com.raveos.common.ApiException;
import com.raveos.common.RateLimiter;
import com.raveos.security.JwtService;
import com.raveos.ticket.dto.TicketResponse;
import com.raveos.ticket.repository.TicketRepository;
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

@Service
public class PersonalDataService {

    private final UserRepository userRepository;
    private final ArtistBookingRequestRepository artistRequestRepository;
    private final TicketRepository ticketRepository;
    private final ActivityService activityService;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;
    private final RateLimiter rateLimiter;

    public PersonalDataService(
            UserRepository userRepository,
            ArtistBookingRequestRepository artistRequestRepository,
            TicketRepository ticketRepository,
            ActivityService activityService,
            JwtService jwtService,
            PasswordEncoder passwordEncoder,
            RateLimiter rateLimiter
    ) {
        this.userRepository = userRepository;
        this.artistRequestRepository = artistRequestRepository;
        this.ticketRepository = ticketRepository;
        this.activityService = activityService;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
        this.rateLimiter = rateLimiter;
    }

    public ProfileUpdateResponse updateProfile(String userId, PersonalProfileRequest request) {
        User user = getUser(userId);
        String email = request.email().trim().toLowerCase();
        if (!email.equals(user.getEmail()) && userRepository.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "Email is already registered");
        }
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setMarketingConsent(request.marketingConsent());
        User saved = userRepository.save(user);
        activityService.record("USER", "UPDATED", "Updated personal profile for \"" + saved.getName() + "\"");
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
                ticketRepository.findByCustomerEmailIgnoreCase(user.getEmail()).stream()
                        .map(TicketResponse::from)
                        .toList()
        );
    }

    public UserResponse requestDeletion(String userId) {
        User user = getUser(userId);
        if (user.getDeletionRequestedAt() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "Account deletion has already been requested");
        }
        user.setDeletionRequestedAt(Instant.now());
        User saved = userRepository.save(user);
        activityService.record("USER", "UPDATED", "Account deletion requested by \"" + saved.getName() + "\"");
        return UserResponse.from(saved);
    }

    public UserResponse cancelDeletion(String userId) {
        User user = getUser(userId);
        user.setDeletionRequestedAt(null);
        User saved = userRepository.save(user);
        activityService.record("USER", "UPDATED", "Account deletion request cancelled by \"" + saved.getName() + "\"");
        return UserResponse.from(saved);
    }

    private User getUser(String userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
    }
}
