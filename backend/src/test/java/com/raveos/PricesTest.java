package com.raveos;

import com.raveos.config.EventExperienceInitializer;
import com.raveos.event.entity.Event;
import com.raveos.ticket.entity.Ticket;
import com.raveos.user.entity.Role;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.ResultActions;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** An empty price means "not on sale". 0 means free. */
class PricesTest extends IntegrationTest {

    @Autowired
    private EventExperienceInitializer startupWriter;

    private String manager;
    private String customer;

    @BeforeEach
    void signIn() {
        manager = tokenFor(createUser(Role.MANAGER));
        customer = tokenFor(createUser(Role.USER));
    }

    private static String event(String prices) {
        return """
                {"name": "Night", "location": "Kenitra", "date": "%s", "startTime": "18:00", "endTime": "23:00",
                 "status": "CONFIRMED", "capacity": 50 %s}""".formatted(LocalDate.now().plusMonths(1), prices);
    }

    private ResultActions book(String eventId, String type) throws Exception {
        return post("/api/tickets/public", customer, """
                {"eventId": "%s", "ticketType": "%s"}""".formatted(eventId, type));
    }

    @Test
    void anEventWithoutPricesGetsNoInventedPrice() throws Exception {
        String id = read(post("/api/events", manager, event(""))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.earlyBirdPrice").isEmpty())
                .andExpect(jsonPath("$.standardPrice").isEmpty())
                .andExpect(jsonPath("$.vipPrice").isEmpty()), "$.id");
        startupWriter.run();

        assertThat(mongo.findById(id, Event.class))
                .extracting(Event::getEarlyBirdPrice, Event::getStandardPrice, Event::getVipPrice).containsOnlyNulls();
        book(id, "STANDARD").andExpect(status().isConflict());
    }

    @Test
    void aPriceThatIsRemovedStopsTheSale() throws Exception {
        String id = read(post("/api/events", manager, event(", \"standardPrice\": 150, \"vipPrice\": 0")), "$.id");
        book(id, "STANDARD").andExpect(status().isCreated()).andExpect(jsonPath("$.price").value(150));
        book(id, "VIP").andExpect(status().isCreated()).andExpect(jsonPath("$.price").value(0));

        send(HttpMethod.PUT, "/api/events/" + id, manager, event(", \"vipPrice\": 0"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.standardPrice").isEmpty())
                .andExpect(jsonPath("$.vipPrice").value(0));

        book(id, "STANDARD").andExpect(status().isConflict());
    }

    @Test
    void anUnknownTicketTypeIsRefused() throws Exception {
        String id = read(post("/api/events", manager, event(", \"standardPrice\": 150")), "$.id");

        book(id, "BACKSTAGE").andExpect(status().isBadRequest());
        post("/api/tickets", manager, staffTicket(id, "BACKSTAGE")).andExpect(status().isBadRequest());

        assertThat(mongo.findAll(Ticket.class)).isEmpty();
    }

    @ParameterizedTest
    @CsvSource({"Standard, STANDARD", "Early Bird, EARLY_BIRD", "vip, VIP"})
    void ticketTypesAreAlwaysSavedTheSameWay(String typed, String saved) throws Exception {
        String id = read(post("/api/events", manager, event("")), "$.id");

        post("/api/tickets", manager, staffTicket(id, typed))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.ticketType").value(saved));
    }

    private static String staffTicket(String eventId, String type) {
        return """
                {"eventId": "%s", "customerName": "Sara", "customerEmail": "sara@test.local",
                 "ticketType": "%s", "price": 0, "status": "VALID"}""".formatted(eventId, type);
    }
}
