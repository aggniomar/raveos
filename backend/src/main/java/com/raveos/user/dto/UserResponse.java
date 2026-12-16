package com.raveos.user.dto;

import com.raveos.user.entity.Role;
import com.raveos.user.entity.User;

import java.time.Instant;

public record UserResponse(
        String id,
        String name,
        String email,
        Role role,
        boolean active,
        boolean pendingApproval,
        Instant privacyAcceptedAt,
        boolean marketingConsent,
        Instant deletionRequestedAt,
        Instant createdAt
) {
    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.isActive(),
                user.isPendingApproval(),
                user.getPrivacyAcceptedAt(),
                user.isMarketingConsent(),
                user.getDeletionRequestedAt(),
                user.getCreatedAt()
        );
    }
}
