package com.raveos.auth.service;

import com.raveos.auth.dto.AuthResponse;
import com.raveos.auth.dto.LoginRequest;
import com.raveos.auth.dto.RegisterRequest;
import com.raveos.auth.dto.RegisterResponse;
import com.raveos.common.ApiException;
import com.raveos.security.JwtService;
import com.raveos.security.UserPrincipal;
import com.raveos.user.dto.UserResponse;
import com.raveos.user.entity.User;
import com.raveos.user.repository.UserRepository;
import com.raveos.user.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserService userService;
    private final UserRepository userRepository;

    public AuthService(
            AuthenticationManager authenticationManager,
            JwtService jwtService,
            UserService userService,
            UserRepository userRepository
    ) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.userService = userService;
        this.userRepository = userRepository;
    }

    public AuthResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();
        userRepository.findByEmail(email).ifPresent(user -> {
            if (user.isPendingApproval()) {
                throw new ApiException(
                        HttpStatus.FORBIDDEN,
                        "Your account is waiting for administrator approval"
                );
            }
            if (!user.isActive()) {
                throw new ApiException(HttpStatus.FORBIDDEN, "Your account is disabled");
            }
        });
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, request.password())
        );
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        User user = principal.getUser();
        String token = jwtService.generateToken(user.getEmail(), user.getRole());
        return AuthResponse.of(token, UserResponse.from(user));
    }

    public RegisterResponse register(RegisterRequest request) {
        UserResponse created = userService.createStaff(
                request.name(),
                request.email(),
                request.password(),
                request.privacyAcknowledged(),
                request.marketingConsent()
        );
        return new RegisterResponse(
                "Account created. An administrator must approve it before you can sign in.",
                created.name(),
                created.email()
        );
    }

    public RegisterResponse registerCustomer(RegisterRequest request) {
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
