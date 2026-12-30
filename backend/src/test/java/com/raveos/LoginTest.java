package com.raveos;

import com.raveos.user.entity.Role;
import com.raveos.user.entity.User;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class LoginTest extends IntegrationTest {

    private static String credentials(String email, String password) {
        return """
                {"email": "%s", "password": "%s"}""".formatted(email, password);
    }

    private static String registration(String email) {
        return """
                {"name": "Sara", "email": "%s", "password": "%s", "privacyAcknowledged": true}"""
                .formatted(email, PASSWORD);
    }

    @Test
    void theTokenFromLoginOpensTheAccount() throws Exception {
        createUser(Role.STAFF);

        String token = read(post("/api/auth/login", null, credentials("STAFF@test.local", PASSWORD))
                .andExpect(status().isOk()), "$.token");

        get("/api/auth/me", token)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("staff@test.local"))
                .andExpect(jsonPath("$.role").value("STAFF"))
                .andExpect(jsonPath("$.password").doesNotExist());
    }

    @Test
    void aWrongPasswordIsRefused() throws Exception {
        createUser(Role.STAFF);

        post("/api/auth/login", null, credentials("staff@test.local", "wrong-password"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid email or password"));
    }

    @Test
    void aDisabledAccountCannotUseItsToken() throws Exception {
        User staff = createUser(Role.STAFF);
        String token = tokenFor(staff);
        staff.setActive(false);
        mongo.save(staff);

        get("/api/events", token).andExpect(status().isForbidden());
        post("/api/auth/login", null, credentials("staff@test.local", PASSWORD))
                .andExpect(status().isForbidden());
    }

    @Test
    void aCustomerCanRegisterThenSignIn() throws Exception {
        post("/api/auth/register/customer", null, registration("sara@test.local"))
                .andExpect(status().isCreated());

        post("/api/auth/login", null, credentials("sara@test.local", PASSWORD))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("USER"));
    }

    @Test
    void anEmailCanRegisterOnlyOnce() throws Exception {
        post("/api/auth/register/customer", null, registration("sara@test.local"))
                .andExpect(status().isCreated());
        post("/api/auth/register/customer", null, registration("Sara@test.local"))
                .andExpect(status().isConflict());

        assertThat(mongo.findAll(User.class)).hasSize(1);
    }

    @Test
    void invalidDetailsAreListed() throws Exception {
        post("/api/auth/register/customer", null, "{\"name\": \"Sara\", \"email\": \"not-an-email\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.details.length()").value(3));
    }
}
