package com.raveos.user.service;

import com.raveos.activity.service.ActivityService;
import com.raveos.common.ApiException;
import com.raveos.common.PageResponse;
import com.raveos.common.TextSearch;
import com.raveos.user.dto.UserCreateRequest;
import com.raveos.user.dto.UserResponse;
import com.raveos.user.dto.UserUpdateRequest;
import com.raveos.user.entity.Role;
import com.raveos.user.entity.User;
import com.raveos.user.repository.UserRepository;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.regex.Pattern;

import static org.springframework.data.mongodb.core.aggregation.Aggregation.limit;
import static org.springframework.data.mongodb.core.aggregation.Aggregation.match;
import static org.springframework.data.mongodb.core.aggregation.Aggregation.newAggregation;
import static org.springframework.data.mongodb.core.aggregation.Aggregation.skip;
import static org.springframework.data.mongodb.core.aggregation.Aggregation.sort;
import static org.springframework.data.mongodb.core.aggregation.Aggregation.stage;
import static org.springframework.data.mongodb.core.query.Criteria.where;
import static org.springframework.data.mongodb.core.query.Query.query;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final MongoTemplate mongo;
    private final PasswordEncoder passwordEncoder;
    private final ActivityService activityService;
    private final PersonalDataService personalDataService;

    public UserService(
            UserRepository userRepository,
            MongoTemplate mongo,
            PasswordEncoder passwordEncoder,
            ActivityService activityService,
            PersonalDataService personalDataService
    ) {
        this.userRepository = userRepository;
        this.mongo = mongo;
        this.passwordEncoder = passwordEncoder;
        this.activityService = activityService;
        this.personalDataService = personalDataService;
    }

    /** Deletion requests first, the oldest at the top. The others in the order they joined. */
    public PageResponse<UserResponse> find(String text, int page, int size) {
        PageRequest pageable = PageResponse.of(page, size, Sort.unsorted());
        Criteria criteria = new Criteria();
        if (text != null && !text.isBlank()) {
            Pattern pattern = TextSearch.containing(text);
            criteria.orOperator(where("name").regex(pattern), where("email").regex(pattern));
        }
        // MongoDB puts empty dates first, so accounts without a request get a date far in the future.
        List<User> users = mongo.aggregate(newAggregation(User.class,
                match(criteria),
                stage("{ $set: { urgency: { $ifNull: [ '$deletionRequestedAt', { $date: '9999-01-01T00:00:00Z' } ] } } }"),
                sort(Sort.by("urgency", "_id")),
                skip(pageable.getOffset()),
                limit(pageable.getPageSize())), User.class).getMappedResults();
        long total = mongo.count(query(criteria), User.class);
        return PageResponse.from(new PageImpl<>(users, pageable, total), UserResponse::from);
    }

    public UserResponse findById(String id) {
        return UserResponse.from(getById(id));
    }

    public User getById(String id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
    }

    public UserResponse create(UserCreateRequest request) {
        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "Email is already registered");
        }
        User user = User.builder()
                .name(request.name().trim())
                .email(email)
                .password(passwordEncoder.encode(request.password()))
                .role(request.role())
                .active(request.active() == null || request.active())
                .pendingApproval(false)
                .createdAt(Instant.now())
                .build();
        User saved = userRepository.save(user);
        activityService.record("USER", "CREATED", "Created " + describe(saved));
        return UserResponse.from(saved);
    }

    public UserResponse update(String id, UserUpdateRequest request, String currentUserId) {
        User user = getById(id);
        if (user.getRole() == Role.ADMIN && request.role() != null && request.role() != Role.ADMIN) {
            if (!userRepository.existsByRoleAndActiveTrueAndPendingApprovalFalseAndIdNot(Role.ADMIN, id)) {
                throw new ApiException(HttpStatus.CONFLICT, "Cannot remove the last administrator");
            }
        }
        if (request.name() != null) {
            user.setName(request.name().trim());
        }
        if (request.email() != null) {
            String email = normalizeEmail(request.email());
            if (!email.equals(user.getEmail()) && userRepository.existsByEmail(email)) {
                throw new ApiException(HttpStatus.CONFLICT, "Email is already registered");
            }
            user.setEmail(email);
        }
        if (request.password() != null && !request.password().isBlank()) {
            user.setPassword(passwordEncoder.encode(request.password()));
            user.endSessions();
        }
        if (request.role() != null) {
            user.setRole(request.role());
        }
        if (request.active() != null) {
            if (!request.active() && id.equals(currentUserId)) {
                throw new ApiException(HttpStatus.CONFLICT, "You cannot deactivate your own account");
            }
            if (!request.active()) {
                user.endSessions();
            }
            user.setActive(request.active());
        }
        User saved = userRepository.save(user);
        activityService.record("USER", "UPDATED", "Updated " + describe(saved));
        return UserResponse.from(saved);
    }

    public void delete(String id, String currentUserId) {
        User user = getById(id);
        if (id.equals(currentUserId)) {
            throw new ApiException(HttpStatus.CONFLICT, "You cannot delete your own account");
        }
        if (user.getRole() == Role.ADMIN && userRepository.countByRole(Role.ADMIN) <= 1) {
            throw new ApiException(HttpStatus.CONFLICT, "Cannot delete the last administrator");
        }
        personalDataService.erase(user);
        userRepository.delete(user);
        activityService.record("USER", "DELETED", "Deleted " + anAccount(user));
    }

    public List<UserResponse> findPendingApprovals() {
        return userRepository.findByPendingApprovalTrueOrderByCreatedAtDesc()
                .stream()
                .map(UserResponse::from)
                .toList();
    }

    public UserResponse approve(String id) {
        User user = getById(id);
        if (!user.isPendingApproval()) {
            throw new ApiException(HttpStatus.CONFLICT, "This account is not waiting for approval");
        }
        user.setPendingApproval(false);
        user.setActive(true);
        User saved = userRepository.save(user);
        activityService.record("USER", "UPDATED", "Approved the registration of " + describe(saved));
        return UserResponse.from(saved);
    }

    public void reject(String id, String currentUserId) {
        User user = getById(id);
        if (!user.isPendingApproval()) {
            throw new ApiException(HttpStatus.CONFLICT, "This account is not waiting for approval");
        }
        if (id.equals(currentUserId)) {
            throw new ApiException(HttpStatus.CONFLICT, "You cannot reject your own account");
        }
        userRepository.delete(user);
        activityService.record("USER", "DELETED", "Rejected the registration of " + anAccount(user));
    }

    public UserResponse createCustomer(
            String name,
            String email,
            String password,
            boolean privacyAcknowledged,
            boolean marketingConsent
    ) {
        String normalized = normalizeEmail(email);
        if (userRepository.existsByEmail(normalized)) {
            throw new ApiException(HttpStatus.CONFLICT, "Email is already registered");
        }
        User user = User.builder()
                .name(name.trim())
                .email(normalized)
                .password(passwordEncoder.encode(password))
                .role(Role.USER)
                .active(true)
                .pendingApproval(false)
                .privacyAcceptedAt(privacyAcknowledged ? Instant.now() : null)
                .marketingConsent(marketingConsent)
                .createdAt(Instant.now())
                .build();
        User saved = userRepository.save(user);
        activityService.record("USER", "CREATED", "A customer signed up");
        return UserResponse.from(saved);
    }

    /** For the activity list: colleagues are named, customers and artists never. */
    private String describe(User user) {
        boolean colleague = user.getRole() != Role.USER && user.getRole() != Role.ARTIST;
        return anAccount(user) + (colleague ? " \"" + user.getName() + "\"" : "");
    }

    private String anAccount(User user) {
        return switch (user.getRole()) {
            case ADMIN -> "an administrator account";
            case MANAGER -> "a manager account";
            case STAFF -> "a staff account";
            case ARTIST -> "an artist account";
            case USER -> "a customer account";
        };
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase();
    }
}
