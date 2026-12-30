package com.raveos.auth.service;

import com.raveos.auth.dto.AuthResponse;
import com.raveos.auth.dto.LoginRequest;
import com.raveos.auth.dto.RegisterRequest;
import com.raveos.auth.dto.RegisterResponse;
import com.raveos.common.RateLimiter;
import com.raveos.security.JwtService;
import com.raveos.security.UserPrincipal;
import com.raveos.user.dto.UserResponse;
import com.raveos.user.entity.User;
import com.raveos.user.repository.UserRepository;
import com.raveos.user.service.UserService;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Duration;

@Service
public class AuthService {

    private static final Duration LOGIN_PERIOD = Duration.ofMinutes(15);
    private static final int LOGINS_PER_ACCOUNT = 10;
    private static final int LOGINS_PER_ADDRESS = 100;
    private static final int REGISTRATIONS_PER_HOUR = 20;

    private final JwtService jwtService;
    private final UserService userService;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final RateLimiter rateLimiter;
    private final String nobodysPassword;

    public AuthService(
            JwtService jwtService,
            UserService userService,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            RateLimiter rateLimiter
    ) {
        this.jwtService = jwtService;
        this.userService = userService;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.rateLimiter = rateLimiter;
        this.nobodysPassword = passwordEncoder.encode("nobody");
    }

    /** An unknown, disabled or waiting account gets the same answer, after the same work, as a wrong password. */
    public AuthResponse login(LoginRequest request, String address) {
        String email = request.email().trim().toLowerCase();
        // Counted per account and address, so a stranger cannot lock someone else out.
        String who = email + "|" + address;
        rateLimiter.check("login-address", address, LOGINS_PER_ADDRESS, LOGIN_PERIOD);
        rateLimiter.check("login", who, LOGINS_PER_ACCOUNT, LOGIN_PERIOD);

        User user = userRepository.findByEmail(email).orElse(null);
        boolean rightPassword = passwordEncoder.matches(
                request.password(), user == null ? nobodysPassword : user.getPassword());
        if (user == null || !rightPassword || !new UserPrincipal(user).isEnabled()) {
            throw new BadCredentialsException("Invalid email or password");
        }
        rateLimiter.forget("login", who, LOGIN_PERIOD);
        return AuthResponse.of(jwtService.generateToken(user), UserResponse.from(user));
    }

    public RegisterResponse registerCustomer(RegisterRequest request, String address) {
        rateLimiter.check("register", address, REGISTRATIONS_PER_HOUR, Duration.ofHours(1));
        UserResponse created = userService.createCustomer(
                request.name(),
                request.email(),
                request.password(),
                request.privacyAcknowledged(),
                request.marketingConsent()
        );
        return new RegisterResponse(
                "Account created. You can now sign in and discover upcoming events.",
                created.name(),
                created.email()
        );
    }

    public UserResponse me(UserPrincipal principal) {
        return UserResponse.from(principal.getUser());
    }
}
