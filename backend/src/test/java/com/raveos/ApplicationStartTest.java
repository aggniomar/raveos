package com.raveos;

import com.raveos.config.DataInitializer;
import com.raveos.user.entity.Role;
import com.raveos.user.entity.User;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ApplicationStartTest extends IntegrationTest {

    @Autowired
    private DataInitializer firstStart;

    @Test
    void firstStartCreatesOnlyTheAdministrator() {
        firstStart.run();
        firstStart.run();

        assertThat(mongo.findAll(User.class))
                .singleElement()
                .satisfies(user -> {
                    assertThat(user.getEmail()).isEqualTo("first-admin@test.local");
                    assertThat(user.getRole()).isEqualTo(Role.ADMIN);
                    assertThat(user.getPassword()).isNotEqualTo(PASSWORD);
                });
    }

    @Test
    void firstAdministratorCanSignIn() throws Exception {
        firstStart.run();

        post("/api/auth/login", null, """
                {"email": "first-admin@test.local", "password": "%s"}""".formatted(PASSWORD))
                .andExpect(status().is(HttpStatus.OK.value()))
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.role").value("ADMIN"))
                .andExpect(jsonPath("$.user.password").doesNotExist());
    }
}
