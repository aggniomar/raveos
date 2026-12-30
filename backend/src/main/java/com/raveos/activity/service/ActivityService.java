package com.raveos.activity.service;

import com.raveos.activity.dto.ActivityResponse;
import com.raveos.activity.entity.Activity;
import com.raveos.activity.repository.ActivityRepository;
import com.raveos.security.UserPrincipal;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Set;

@Service
public class ActivityService {

    private static final Logger log = LoggerFactory.getLogger(ActivityService.class);

    private static final String DELETED = "Deleted user";
    private static final List<String> ABOUT_PEOPLE =
            List.of("USER", "ARTIST", "ARTIST_APPLICATION", "ARTIST_REQUEST");

    private final ActivityRepository activityRepository;

    public ActivityService(ActivityRepository activityRepository) {
        this.activityRepository = activityRepository;
    }

    public List<ActivityResponse> findRecent() {
        return activityRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 100))
                .stream()
                .map(ActivityResponse::from)
                .toList();
    }

    public void record(String type, String action, String title) {
        try {
            UserPrincipal principal = currentUser();
            Activity activity = Activity.builder()
                    .type(type)
                    .action(action)
                    .title(title)
                    .actorId(principal == null ? null : principal.getId())
                    .actorName(principal == null ? "System" : principal.getUser().getName())
                    .actorRole(principal == null ? "SYSTEM" : principal.getRole().name())
                    .createdAt(Instant.now())
                    .build();
            activityRepository.save(activity);
        } catch (Exception ex) {
            log.warn("Could not record activity: {}", ex.getClass().getName());
        }
    }

    /** Removes a deleted person from the list: as the author, and in the older texts that name them. */
    public void forget(String userId, Set<String> names) {
        List<Activity> activities = activityRepository.findByActorIdOrTypeIn(userId, ABOUT_PEOPLE);
        List<Activity> changed = new ArrayList<>();
        for (Activity activity : activities) {
            boolean author = userId.equals(activity.getActorId());
            String title = ABOUT_PEOPLE.contains(activity.getType())
                    ? withoutNames(activity.getTitle(), names) : activity.getTitle();
            if (author || !Objects.equals(title, activity.getTitle())) {
                activity.setTitle(title);
                if (author) {
                    activity.setActorId(null);
                    activity.setActorName(DELETED);
                }
                changed.add(activity);
            }
        }
        activityRepository.saveAll(changed);
    }

    private String withoutNames(String title, Set<String> names) {
        if (title == null) {
            return null;
        }
        for (String name : names) {
            title = title.replace("\"" + name + "\"", "\"" + DELETED + "\"").replace("(" + name + ")", "(" + DELETED + ")");
        }
        return title;
    }

    private UserPrincipal currentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof UserPrincipal principal) {
            return principal;
        }
        return null;
    }
}
