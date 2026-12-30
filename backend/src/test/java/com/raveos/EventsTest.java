package com.raveos;

import com.raveos.user.entity.Role;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;

import java.time.LocalDate;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class EventsTest extends IntegrationTest {

    private static final LocalDate NEXT_MONTH = LocalDate.now().plusMonths(1);

    private String manager;

    @BeforeEach
    void signIn() {
        manager = tokenFor(createUser(Role.MANAGER));
    }

    private static String event(String name, LocalDate date, int capacity) {
        return """
                {"name": "%s", "location": "Kenitra", "date": "%s", "startTime": "18:00", "endTime": "23:00",
                 "status": "CONFIRMED", "capacity": %d, "standardPrice": 150.50}"""
                .formatted(name, date, capacity);
    }

    private String createEvent(String name, LocalDate date, int capacity) throws Exception {
        return read(post("/api/events", manager, event(name, date, capacity))
                .andExpect(status().isCreated()), "$.id");
    }

    private static String ticket(String eventId) {
        return """
                {"eventId": "%s", "ticketType": "STANDARD"}""".formatted(eventId);
    }

    @Test
    void aSavedEventComesBackTheSame() throws Exception {
        String id = createEvent("Night One", NEXT_MONTH, 200);

        get("/api/events/" + id, manager)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Night One"))
                .andExpect(jsonPath("$.date").value(NEXT_MONTH.toString()))
                .andExpect(jsonPath("$.startTime").value("18:00:00"))
                .andExpect(jsonPath("$.endTime").value("23:00:00"))
                .andExpect(jsonPath("$.standardPrice").value(150.50))
                .andExpect(jsonPath("$.capacity").value(200))
                .andExpect(jsonPath("$.createdAt").isString());
    }

    @Test
    void anEventCanBeChangedCancelledAndDeleted() throws Exception {
        String id = createEvent("Night One", NEXT_MONTH, 200);

        send(HttpMethod.PUT, "/api/events/" + id, manager, event("Night Two", NEXT_MONTH, 300))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Night Two"));
        post("/api/events/" + id + "/cancel", manager, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));
        send(HttpMethod.DELETE, "/api/events/" + id, manager, null).andExpect(status().isNoContent());
        get("/api/events/" + id, manager).andExpect(status().isNotFound());
    }

    @Test
    void customersSeeOnlyFutureEventsThatAreNotCancelled() throws Exception {
        createEvent("Past", LocalDate.now().minusDays(10), 200);
        createEvent("Later", NEXT_MONTH.plusDays(1), 200);
        createEvent("Sooner", NEXT_MONTH, 200);
        String cancelled = createEvent("Cancelled", NEXT_MONTH, 200);
        post("/api/events/" + cancelled + "/cancel", manager, null).andExpect(status().isOk());

        get("/api/events/public", tokenFor(createUser(Role.USER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].name").value("Sooner"))
                .andExpect(jsonPath("$[1].name").value("Later"));
    }

    @Test
    void aFullEventRefusesTheNextTicket() throws Exception {
        String id = createEvent("Small", NEXT_MONTH, 1);
        String customer = tokenFor(createUser(Role.USER));

        post("/api/tickets/public", customer, ticket(id))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.price").value(150.50))
                .andExpect(jsonPath("$.status").value("VALID"));
        post("/api/tickets/public", customer, ticket(id)).andExpect(status().isConflict());

        get("/api/events/" + id, manager).andExpect(jsonPath("$.enrolled").value(1));
    }
}
