package com.raveos;

import com.raveos.common.GlobalExceptionHandler;
import com.raveos.user.entity.Role;
import com.raveos.user.entity.User;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockHttpServletRequest;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(OutputCaptureExtension.class)
class SessionTest extends IntegrationTest {

    private static final String NEW_PASSWORD = "another-password-2";

    @Autowired
    private GlobalExceptionHandler errors;

    private static String credentials(String email, String password) {
        return """
                {"email": "%s", "password": "%s"}""".formatted(email, password);
    }

    private static String newPassword(String current, String next) {
        return """
                {"currentPassword": "%s", "newPassword": "%s"}""".formatted(current, next);
    }

    private static String signedToken(String subject, Instant expiry, String secret) {
        return Jwts.builder().subject(subject).claim("version", 0).expiration(Date.from(expiry))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8))).compact();
    }

    @Test
    void anExpiredForgedOrBrokenTokenMeansSignInAgain() throws Exception {
        String id = createUser(Role.STAFF).getId();
        Instant later = Instant.now().plusSeconds(600);

        get("/api/events", signedToken(id, later, SECRET)).andExpect(status().isOk());
        get("/api/events", signedToken(id, Instant.now().minusSeconds(1), SECRET))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Please sign in again"));
        get("/api/events", signedToken(id, later, "x".repeat(40))).andExpect(status().isUnauthorized());
        get("/api/events", "not-a-token").andExpect(status().isUnauthorized());
    }

    @Test
    void theTokenOfADeletedAccountMeansSignInAgain() throws Exception {
        User staff = createUser(Role.STAFF);
        String token = tokenFor(staff);
        mongo.remove(staff);

        get("/api/events", token).andExpect(status().isUnauthorized());
        get("/api/events/public", token).andExpect(status().isOk());
    }

    @Test
    void changingTheEmailKeepsThePersonSignedIn() throws Exception {
        User staff = createUser(Role.STAFF);
        String token = tokenFor(staff);
        staff.setEmail("new-address@test.local");
        mongo.save(staff);

        get("/api/auth/me", token).andExpect(jsonPath("$.email").value("new-address@test.local"));
    }

    @Test
    void aDeactivatedAccountLosesItsTokensForGood() throws Exception {
        String admin = tokenFor(createUser(Role.ADMIN));
        User staff = createUser(Role.STAFF);
        String token = tokenFor(staff);

        send(HttpMethod.PUT, "/api/users/" + staff.getId(), admin, "{\"active\": false}").andExpect(status().isOk());
        get("/api/events", token).andExpect(status().isUnauthorized());
        send(HttpMethod.PUT, "/api/users/" + staff.getId(), admin, "{\"active\": true}").andExpect(status().isOk());
        get("/api/events", token).andExpect(status().isUnauthorized());
    }

    @Test
    void theLoginAnswerNeverRevealsTheStateOfAnAccount() throws Exception {
        createUser(Role.USER, "normal@test.local");
        User disabled = createUser(Role.USER, "disabled@test.local");
        disabled.setActive(false);
        mongo.save(disabled);
        User pending = createUser(Role.STAFF, "pending@test.local");
        pending.setPendingApproval(true);
        mongo.save(pending);

        String wrong = "wrong-password";
        for (String attempt : new String[]{
                credentials("normal@test.local", wrong),
                credentials("nobody@test.local", wrong),
                credentials("disabled@test.local", wrong), credentials("disabled@test.local", PASSWORD),
                credentials("pending@test.local", wrong), credentials("pending@test.local", PASSWORD)}) {
            post("/api/auth/login", null, attempt)
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.message").value("Invalid email or password"));
        }
    }

    @Test
    void tooManyWrongPasswordsMustWait() throws Exception {
        createUser(Role.ADMIN);
        createUser(Role.STAFF);
        itIsNow("2027-03-12T12:00");
        for (int i = 0; i < 10; i++) {
            post("/api/auth/login", null, credentials("admin@test.local", "wrong-password"))
                    .andExpect(status().isUnauthorized());
        }

        post("/api/auth/login", null, credentials("admin@test.local", PASSWORD))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.message").value("Too many attempts. Please try again later."));
        post("/api/auth/login", null, credentials("staff@test.local", PASSWORD)).andExpect(status().isOk());

        itIsNow("2027-03-12T12:16");
        post("/api/auth/login", null, credentials("admin@test.local", PASSWORD)).andExpect(status().isOk());
    }

    @Test
    void aSuccessfulLoginForgetsTheEarlierMistakes() throws Exception {
        createUser(Role.STAFF);
        for (int round = 0; round < 2; round++) {
            for (int i = 0; i < 9; i++) {
                post("/api/auth/login", null, credentials("staff@test.local", "wrong-password"))
                        .andExpect(status().isUnauthorized());
            }
            post("/api/auth/login", null, credentials("staff@test.local", PASSWORD)).andExpect(status().isOk());
        }
    }

    @Test
    void theAttemptLimitKeepsNoEmailOrAddress() throws Exception {
        post("/api/auth/login", null, credentials("sara@test.local", "wrong-password"));

        assertThat(mongo.getCollection("rate_limits").find()).isNotEmpty()
                .allSatisfy(saved -> assertThat(saved.toJson()).doesNotContain("sara", "127.0.0.1"));
    }

    @Test
    void changingMyPasswordSignsOutTheOtherDevices() throws Exception {
        User user = createUser(Role.USER);
        String otherDevice = tokenFor(user);

        String token = read(post("/api/me/password", tokenFor(user), newPassword(PASSWORD, NEW_PASSWORD))
                .andExpect(status().isOk()), "$.token");

        get("/api/auth/me", token).andExpect(status().isOk());
        get("/api/auth/me", otherDevice).andExpect(status().isUnauthorized());
        post("/api/auth/login", null, credentials("user@test.local", PASSWORD)).andExpect(status().isUnauthorized());
        post("/api/auth/login", null, credentials("user@test.local", NEW_PASSWORD)).andExpect(status().isOk());
    }

    @Test
    void changingMyPasswordNeedsTheCurrentOne() throws Exception {
        String token = tokenFor(createUser(Role.USER));

        // Not 401: the person stays signed in.
        post("/api/me/password", token, newPassword("wrong-password", NEW_PASSWORD))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Your current password is not correct"));
        post("/api/me/password", token, newPassword(PASSWORD, "short")).andExpect(status().isBadRequest());
        get("/api/auth/me", token).andExpect(status().isOk());
    }

    @Test
    void aPasswordResetByAnAdministratorEndsTheOldSessions() throws Exception {
        User staff = createUser(Role.STAFF);
        String token = tokenFor(staff);

        send(HttpMethod.PUT, "/api/users/" + staff.getId(), tokenFor(createUser(Role.ADMIN)),
                "{\"password\": \"" + NEW_PASSWORD + "\"}").andExpect(status().isOk());

        get("/api/auth/me", token).andExpect(status().isUnauthorized());
        post("/api/auth/login", null, credentials("staff@test.local", NEW_PASSWORD)).andExpect(status().isOk());
    }

    @Test
    void theLastActiveAdministratorKeepsTheRole() throws Exception {
        User admin = createUser(Role.ADMIN);
        User former = createUser(Role.ADMIN, "former@test.local");
        former.setActive(false);
        mongo.save(former);
        String path = "/api/users/" + admin.getId();

        send(HttpMethod.PUT, path, tokenFor(admin), "{\"role\": \"STAFF\"}").andExpect(status().isConflict());
        send(HttpMethod.PUT, "/api/users/" + former.getId(), tokenFor(admin), "{\"role\": \"STAFF\"}")
                .andExpect(status().isOk());

        createUser(Role.ADMIN, "second@test.local");
        send(HttpMethod.PUT, path, tokenFor(admin), "{\"role\": \"STAFF\"}").andExpect(status().isOk());
    }

    @Test
    void aPasswordTooLongToHashIsRefusedClearly() throws Exception {
        // 40 letters, but 80 bytes: the hash accepts 72 bytes.
        String tooLong = "é".repeat(40);

        post("/api/me/password", tokenFor(createUser(Role.USER)), newPassword(PASSWORD, tooLong))
                .andExpect(status().isBadRequest());
        post("/api/auth/login", null, credentials("user@test.local", tooLong)).andExpect(status().isUnauthorized());
    }

    @Test
    void nobodyCanSignUpAsStaff() throws Exception {
        post("/api/auth/register", null, """
                {"name": "Eve", "email": "eve@test.local", "password": "%s", "privacyAcknowledged": true}"""
                .formatted(PASSWORD)).andExpect(status().isUnauthorized());

        assertThat(mongo.findAll(User.class)).isEmpty();
    }

    @Test
    void anUnexpectedErrorIsLoggedWithoutItsMessage(CapturedOutput output) {
        var request = new MockHttpServletRequest("GET", "/api/events");
        var cause = new IllegalArgumentException("duplicate key: sara@test.local");

        var answer = errors.handleGeneric(new IllegalStateException("for sara@test.local", cause), request);

        assertThat(answer.getStatusCode().value()).isEqualTo(500);
        assertThat(output).contains("GET /api/events", "IllegalStateException", "IllegalArgumentException", "SessionTest")
                .doesNotContain("sara@test.local");
    }

    @Test
    void aBadRequestIsNotAServerError() throws Exception {
        String manager = tokenFor(createUser(Role.MANAGER));

        post("/api/events", manager, "{not json").andExpect(status().isBadRequest());
        get("/api/events?status=UNKNOWN", manager).andExpect(status().isBadRequest());
        get("/api/nothing-here", manager).andExpect(status().isNotFound());
        send(HttpMethod.DELETE, "/api/events", manager, null).andExpect(status().isMethodNotAllowed());
    }
}
