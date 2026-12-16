package com.raveos.config;

import com.raveos.user.entity.Role;
import com.raveos.user.entity.User;
import com.raveos.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
@Order(1)
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${raveos.admin.email}")
    private String adminEmail;

    @Value("${raveos.admin.password}")
    private String adminPassword;

    @Value("${raveos.manager.email:}")
    private String managerEmail;

    @Value("${raveos.manager.password:}")
    private String managerPassword;

    @Value("${raveos.staff.email:}")
    private String staffEmail;

    @Value("${raveos.staff.password:}")
    private String staffPassword;

    public DataInitializer(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (adminEmail == null || adminEmail.isBlank() || adminPassword == null || adminPassword.isBlank()) {
            log.warn("ADMIN_EMAIL or ADMIN_PASSWORD is not set. Skipping initial admin creation.");
        } else {
            createIfMissing("RaveOS Admin", adminEmail, adminPassword, Role.ADMIN);
        }
        createIfMissing("RaveOS Manager", managerEmail, managerPassword, Role.MANAGER);
        createIfMissing("RaveOS Staff", staffEmail, staffPassword, Role.STAFF);
    }

    private void createIfMissing(String name, String rawEmail, String password, Role role) {
        if (rawEmail == null || rawEmail.isBlank() || password == null || password.isBlank()) {
            return;
        }
        String email = rawEmail.trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            return;
        }
        userRepository.save(User.builder()
                .name(name)
                .email(email)
                .password(passwordEncoder.encode(password))
                .role(role)
                .active(true)
                .pendingApproval(false)
                .createdAt(Instant.now())
                .build());
        log.info("Initial {} user created for {}", role, email);
    }
}
