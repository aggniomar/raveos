package com.raveos;

import com.raveos.user.entity.Role;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.http.HttpMethod;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Who may open what, as it works today. An empty body gives 400 when the role is accepted. */
class AccessRulesTest extends IntegrationTest {

    @ParameterizedTest(name = "{0} {1}")
    @CsvSource({
            //      path                          visitor USER ARTIST STAFF MANAGER ADMIN
            "GET,  /api/users,                    403, 403, 403, 403, 403, 200",
            "GET,  /api/activities,               403, 403, 403, 403, 200, 200",
            "GET,  /api/events/public,            403, 200, 200, 200, 200, 200",
            "GET,  /api/artists/available,        403, 200, 200, 200, 200, 200",
            "GET,  /api/artist-booking-requests/mine, 403, 200, 200, 200, 200, 200",
            "GET,  /api/dashboard/stats,          403, 403, 403, 200, 200, 200",
            "GET,  /api/events,                   403, 403, 403, 200, 200, 200",
            "GET,  /api/artists,                  403, 403, 403, 200, 200, 200",
            "GET,  /api/equipment,                403, 403, 403, 200, 200, 200",
            "GET,  /api/bookings,                 403, 403, 403, 200, 200, 200",
            "GET,  /api/tickets,                  403, 403, 403, 200, 200, 200",
            "GET,  /api/auth/me,                  403, 200, 200, 200, 200, 200",
            "POST, /api/users,                    403, 403, 403, 403, 403, 400",
            "POST, /api/events,                   403, 403, 403, 403, 400, 400",
            "POST, /api/artists,                  403, 403, 403, 403, 400, 400",
            "POST, /api/equipment,                403, 403, 403, 403, 400, 400",
            "POST, /api/bookings,                 403, 403, 403, 400, 400, 400",
            "POST, /api/tickets,                  403, 403, 403, 400, 400, 400",
            "POST, /api/tickets/public,           403, 400, 400, 400, 400, 400",
    })
    void eachRoleGetsOnlyItsOwnPages(String method, String path, int visitor, int user, int artist,
                                     int staff, int manager, int admin) throws Exception {
        HttpMethod verb = HttpMethod.valueOf(method);
        String body = verb == HttpMethod.POST ? "{}" : null;

        send(verb, path, null, body).andExpect(status().is(visitor));
        send(verb, path, tokenFor(createUser(Role.USER)), body).andExpect(status().is(user));
        send(verb, path, tokenFor(createUser(Role.ARTIST)), body).andExpect(status().is(artist));
        send(verb, path, tokenFor(createUser(Role.STAFF)), body).andExpect(status().is(staff));
        send(verb, path, tokenFor(createUser(Role.MANAGER)), body).andExpect(status().is(manager));
        send(verb, path, tokenFor(createUser(Role.ADMIN)), body).andExpect(status().is(admin));
    }
}
