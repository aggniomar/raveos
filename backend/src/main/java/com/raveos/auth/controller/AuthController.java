package com.raveos.auth.controller;

import com.raveos.auth.dto.AuthResponse;
import com.raveos.auth.dto.LoginRequest;
import com.raveos.auth.dto.RegisterRequest;
import com.raveos.auth.dto.RegisterResponse;
import com.raveos.auth.service.AuthService;
import com.raveos.security.UserPrincipal;
import com.raveos.user.dto.UserResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        return authService.login(request, http.getRemoteAddr());
    }

    @PostMapping("/register/customer")
    @ResponseStatus(HttpStatus.CREATED)
    public RegisterResponse registerCustomer(@Valid @RequestBody RegisterRequest request, HttpServletRequest http) {
        return authService.registerCustomer(request, http.getRemoteAddr());
    }

    @GetMapping("/me")
    public UserResponse me(@AuthenticationPrincipal UserPrincipal principal) {
        return authService.me(principal);
    }
}
