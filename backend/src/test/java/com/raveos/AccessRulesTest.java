package com.raveos;

import com.raveos.user.entity.Role;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpMethod;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

import java.util.Arrays;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Who may open what. 401: sign in first. 403: this role may not.
 * When the role is accepted, the empty body gives 400 and the unknown id gives 404.
 */
class AccessRulesTest extends IntegrationTest {

    private static final String RULES = """
            METHOD path                                      visitor USER ARTIST STAFF MANAGER ADMIN
            POST   /api/auth/login                               400 400 400 400 400 400
            POST   /api/auth/register/customer                   400 400 400 400 400 400
            GET    /api/auth/me                                  401 200 200 200 200 200
            GET    /api/events/public                            200 200 200 200 200 200
            GET    /api/events/public/{id}                       404 404 404 404 404 404
            GET    /api/artists/available                        200 200 200 200 200 200
            GET    /api/uploads/{filename:.+}                    404 404 404 404 404 404
            PUT    /api/me/profile                               401 400 400 400 400 400
            POST   /api/me/password                              401 400 400 400 400 400
            GET    /api/me/export                                401 200 200 200 200 200
            POST   /api/me/deletion-request                      401 200 200 200 200 200
            DELETE /api/me/deletion-request                      401 200 200 200 200 200
            GET    /api/users                                    401 403 403 403 403 200
            GET    /api/users/pending                            401 403 403 403 403 200
            GET    /api/users/{id}                               401 403 403 403 403 404
            POST   /api/users                                    401 403 403 403 403 400
            PUT    /api/users/{id}                               401 403 403 403 403 404
            DELETE /api/users/{id}                               401 403 403 403 403 404
            POST   /api/users/{id}/approve                       401 403 403 403 403 404
            POST   /api/users/{id}/reject                        401 403 403 403 403 404
            GET    /api/activities                               401 403 403 403 200 200
            GET    /api/dashboard/stats                          401 403 403 200 200 200
            GET    /api/events                                   401 403 403 200 200 200
            GET    /api/events/{id}                              401 403 403 404 404 404
            POST   /api/events                                   401 403 403 403 400 400
            PUT    /api/events/{id}                              401 403 403 403 400 400
            POST   /api/events/{id}/cancel                       401 403 403 403 404 404
            DELETE /api/events/{id}                              401 403 403 403 404 404
            GET    /api/artists                                  401 403 403 200 200 200
            GET    /api/artists/{id}                             401 403 403 404 404 404
            POST   /api/artists                                  401 403 403 403 400 400
            PUT    /api/artists/{id}                             401 403 403 403 400 400
            DELETE /api/artists/{id}                             401 403 403 403 404 404
            GET    /api/artists/me                               401 403 404 403 403 403
            POST   /api/artists/me                               401 403 400 403 403 403
            PUT    /api/artists/me                               401 403 400 403 403 403
            DELETE /api/artists/me                               401 403 404 403 403 403
            GET    /api/equipment                                401 403 403 200 200 200
            GET    /api/equipment/{id}                           401 403 403 404 404 404
            POST   /api/equipment                                401 403 403 403 400 400
            PUT    /api/equipment/{id}                           401 403 403 403 400 400
            DELETE /api/equipment/{id}                           401 403 403 403 404 404
            GET    /api/bookings                                 401 403 403 200 200 200
            GET    /api/bookings/{id}                            401 403 403 404 404 404
            POST   /api/bookings                                 401 403 403 400 400 400
            PUT    /api/bookings/{id}                            401 403 403 400 400 400
            POST   /api/bookings/{id}/cancel                     401 403 403 404 404 404
            DELETE /api/bookings/{id}                            401 403 403 404 404 404
            GET    /api/tickets                                  401 403 403 200 200 200
            GET    /api/tickets/stats                            401 403 403 200 200 200
            GET    /api/tickets/{id}                             401 403 403 404 404 404
            POST   /api/tickets                                  401 403 403 400 400 400
            PUT    /api/tickets/{id}                             401 403 403 400 400 400
            DELETE /api/tickets/{id}                             401 403 403 404 404 404
            POST   /api/reservations                             400 400 400 400 400 400
            GET    /api/reservations                             401 403 403 200 200 200
            POST   /api/reservations/{id}/confirm                401 403 403 404 404 404
            POST   /api/reservations/{id}/cancel                 401 403 403 404 404 404
            POST   /api/reservations/{id}/admit                  401 403 403 400 400 400
            GET    /api/artist-booking-requests                  401 403 403 200 200 200
            GET    /api/artist-booking-requests/mine             401 200 200 200 200 200
            GET    /api/artist-booking-requests/inbox            401 403 404 403 403 403
            POST   /api/artist-booking-requests                  401 400 400 400 400 400
            POST   /api/artist-booking-requests/notifications/read 401 204 204 403 403 403
            POST   /api/artist-booking-requests/{id}/confirm     401 403 404 404 404 404
            POST   /api/artist-booking-requests/{id}/decline     401 403 404 404 404 404
            PUT    /api/artist-booking-requests/{id}/reply       401 403 404 404 404 404
            DELETE /api/artist-booking-requests/{id}             401 403 404 404 404 404
            GET    /api/artist-applications                      401 403 403 200 200 200
            GET    /api/artist-applications/mine                 401 200 200 403 403 403
            POST   /api/artist-applications                      401 400 403 403 403 403
            POST   /api/artist-applications/{id}/approve         401 403 403 404 404 404
            POST   /api/artist-applications/{id}/decline         401 403 403 404 404 404
            """;

    /** Needs a file and not a JSON body: see UploadsTest. */
    private static final Set<String> TESTED_ELSEWHERE = Set.of("POST /api/uploads");

    @Autowired
    @Qualifier("requestMappingHandlerMapping")
    private RequestMappingHandlerMapping routes;

    static Stream<String> rules() {
        return RULES.lines().skip(1);
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("rules")
    void eachRoleGetsOnlyItsOwnPages(String rule) throws Exception {
        String[] parts = rule.trim().split("\\s+");
        HttpMethod method = HttpMethod.valueOf(parts[0]);
        String path = parts[1].replaceAll("\\{.*}", "unknown");
        String body = method == HttpMethod.POST || method == HttpMethod.PUT ? "{}" : null;

        send(method, path, null, body).andExpect(status().is(Integer.parseInt(parts[2])));
        Role[] roles = {Role.USER, Role.ARTIST, Role.STAFF, Role.MANAGER, Role.ADMIN};
        for (int i = 0; i < roles.length; i++) {
            var answer = send(method, path, tokenFor(createUser(roles[i])), body).andReturn().getResponse();
            assertThat(answer.getStatus()).as(roles[i].name()).isEqualTo(Integer.parseInt(parts[3 + i]));
        }
    }

    @Test
    void everyRouteHasARule() {
        Set<String> existing = routes.getHandlerMethods().keySet().stream()
                .flatMap(info -> info.getMethodsCondition().getMethods().stream()
                        .flatMap(method -> info.getPatternValues().stream().map(path -> method + " " + path)))
                .filter(route -> route.contains(" /api/"))
                .filter(route -> !TESTED_ELSEWHERE.contains(route))
                .collect(Collectors.toCollection(TreeSet::new));

        Set<String> tested = rules()
                .map(rule -> String.join(" ", Arrays.copyOf(rule.trim().split("\\s+"), 2)))
                .collect(Collectors.toCollection(TreeSet::new));

        assertThat(tested).isEqualTo(existing);
    }
}
