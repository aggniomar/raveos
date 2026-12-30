package com.raveos.user.repository;

import com.raveos.user.entity.Role;
import com.raveos.user.entity.User;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends MongoRepository<User, String> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    long countByRole(Role role);

    /** Another administrator who can really sign in. */
    boolean existsByRoleAndActiveTrueAndPendingApprovalFalseAndIdNot(Role role, String id);

    List<User> findByPendingApprovalTrueOrderByCreatedAtDesc();
}
