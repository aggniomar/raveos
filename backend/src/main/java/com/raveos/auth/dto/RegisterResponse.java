package com.raveos.auth.dto;

public record RegisterResponse(
        String message,
        String name,
        String email
) {
}
