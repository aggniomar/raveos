package com.raveos.activity.dto;

import com.raveos.activity.entity.Activity;

import java.time.Instant;

public record ActivityResponse(
        String id,
        String type,
        String action,
        String title,
        String actorId,
        String actorName,
        String actorRole,
        Instant createdAt
) {
    public static ActivityResponse from(Activity activity) {
        return new ActivityResponse(
                activity.getId(),
                activity.getType(),
                activity.getAction(),
                activity.getTitle(),
                activity.getActorId(),
                activity.getActorName(),
                activity.getActorRole(),
                activity.getCreatedAt()
        );
    }
}
