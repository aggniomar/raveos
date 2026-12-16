package com.raveos.user.dto;

public record ProfileUpdateResponse(
        String token,
        UserResponse user
) {
}
