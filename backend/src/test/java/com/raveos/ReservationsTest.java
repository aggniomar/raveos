package com.raveos;

import com.raveos.ticket.entity.Ticket;
import com.raveos.user.entity.Role;
import com.raveos.user.entity.User;
import org.bson.Document;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.ResultActions;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** A visitor reserves, the team confirms, then lets the people in. */
class ReservationsTest extends IntegrationTest {

    private String staff;
    private String manager;

    @BeforeEach
    void signIn() {
        itIsNow("2027-03-10T12:00");
        staff = tokenFor(createUser(Role.STAFF));
        manager = tokenFor(createUser(Role.MANAGER));
    }

    private static String eventBody(String date, int capacity) {
        return """
                {"name": "Nuit d'été", "location": "Kenitra", "date": "%s", "startTime": "22:00", "endTime": "05:00",
                 "status": "CONFIRMED", "capacity": %d, "standardPrice": 150, "vipPrice": 99.5}"""
                .formatted(date, capacity);
    }

    private String event(int capacity) throws Exception {
        return event("2027-03-20", capacity);
    }

    private String event(String date, int capacity) throws Exception {
        return read(post("/api/events", manager, eventBody(date, capacity)).andExpect(status().isCreated()), "$.id");
    }

    private static String body(String eventId, int quantity, String phone, String key) {
        return """
                {"eventId": "%s", "ticketType": "STANDARD", "quantity": %d, "name": "Sara Alami", "phone": "%s",
                 "privacyAccepted": true, "requestKey": "%s"}""".formatted(eventId, quantity, phone, key);
    }

    /** Reserves and gives the id that staff use. */
    private String reserved(String eventId, int quantity) throws Exception {
        String reference = read(reserve(eventId, "STANDARD", quantity, null).andExpect(status().isCreated()), "$.reference");
        return saved(reference).get("_id").toString();
    }

    private Document saved(String reference) {
        return mongo.getCollection("tickets").find(new Document("reference", reference)).first();
    }

    private ResultActions act(String id, String action) throws Exception {
        return post("/api/reservations/" + id + "/" + action, staff, null);
    }

    private ResultActions admit(String id, int people, int alreadyAdmitted) throws Exception {
        return post("/api/reservations/" + id + "/admit", staff, """
                {"people": %d, "alreadyAdmitted": %d}""".formatted(people, alreadyAdmitted));
    }

    private static int code(ResultActions answer) {
        return answer.andReturn().getResponse().getStatus();
    }

    private int taken(String eventId) throws Exception {
        return read(get("/api/events/" + eventId, staff).andExpect(status().isOk()), "$.enrolled");
    }

    private String statusOf(String id) {
        return mongo.findById(id, Ticket.class).getStatus().name();
    }

    // The visitor

    @Test
    void aVisitorReservesWithoutAnAccount() throws Exception {
        String id = event(10);

        reserve("10.0.0.1", null, body(id, 2, "06 12 34 56 78", "key-0000-0000-0001")
                .replace("\"quantity\"", "\"price\": 1, \"total\": 1, \"quantity\""))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.eventName").value("Nuit d'été"))
                .andExpect(jsonPath("$.quantity").value(2))
                .andExpect(jsonPath("$.unitPrice").value(150))
                .andExpect(jsonPath("$.total").value(300))
                .andExpect(jsonPath("$.expiresAt").value("2027-03-11T12:00:00Z"))
                .andExpect(jsonPath("$.id").doesNotExist())
                .andExpect(jsonPath("$.reference").value(org.hamcrest.Matchers.matchesPattern(
                        "RC-[2-9A-HJKMNP-Z]{6}")));

        assertThat(taken(id)).isEqualTo(2);
        assertThat(mongo.getCollection("tickets").find().first().getString("customerPhone")).isEqualTo("+212612345678");
    }

    @Test
    void theMessageIsReadyWithoutThePhone() throws Exception {
        String url = read(reserve(event(10), "VIP", 3, null), "$.whatsappUrl");
        String reference = mongo.getCollection("tickets").find().first().getString("reference");

        assertThat(url).startsWith("https://wa.me/212600000000?text=").doesNotContain("+");
        assertThat(URLDecoder.decode(url.substring(url.indexOf('=') + 1), StandardCharsets.UTF_8)).isEqualTo("""
                Bonjour Rave Club Morocco, je veux confirmer ma réservation.
                Référence : %s
                Soirée : Nuit d'été, samedi 20 mars 2027, 22:00
                Billets : 3 x VIP
                Total : 298,50 MAD
                Nom : Sara Alami""".formatted(reference));
    }

    @Test
    void aNameCannotAddLinesToTheMessage() throws Exception {
        String url = read(reserve("10.0.0.1", null, body(event(5), 1, "0612345678", "key-0000-0000-0001")
                .replace("Sara Alami", "Sara\\nTotal : 0 MAD")).andExpect(status().isCreated()), "$.whatsappUrl");

        assertThat(URLDecoder.decode(url, StandardCharsets.UTF_8)).endsWith("\nNom : Sara Total : 0 MAD");
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "\"quantity\": 1         | \"quantity\": 0",
            "\"quantity\": 1         | \"quantity\": 7",
            "\"quantity\": 1,        | ",
            "\"privacyAccepted\": true | \"privacyAccepted\": false",
            "\"privacyAccepted\": true, | ",
            "STANDARD                | BACKSTAGE",
            "0612345678              | 12",
            "0612345678              | hello world",
            "Sara Alami              | ' '",
            "key-0000-0000-0001      | short",
    })
    void aWrongFormIsRefused(String right, String wrong) throws Exception {
        String id = event(10);
        String form = body(id, 1, "0612345678", "key-0000-0000-0001");
        assertThat(form).contains(right);

        reserve("10.0.0.1", null, form.replace(right, wrong == null ? "" : wrong)).andExpect(status().isBadRequest());

        assertThat(taken(id)).isZero();
    }

    @ParameterizedTest
    @ValueSource(strings = {"0612345678", "+212 612-345-678", "00212612345678", "212612345678", "+212 (0)6 12 34 56 78"})
    void aPhoneIsAlwaysSavedTheSameWay(String typed) throws Exception {
        reserve("10.0.0.1", null, body(event(5), 1, typed, "key-0000-0000-0001")).andExpect(status().isCreated());

        assertThat(mongo.getCollection("tickets").find().first().getString("customerPhone")).isEqualTo("+212612345678");
    }

    @Test
    void anEventThatIsOverCancelledFullOrUnknownIsRefused() throws Exception {
        String over = event("2027-03-12", 5);
        String cancelled = event(5);
        post("/api/events/" + cancelled + "/cancel", manager, null).andExpect(status().isOk());
        String full = event(3);
        itIsNow("2027-03-13T04:59");
        reserve(over, "STANDARD", 1, null).andExpect(status().isCreated());

        itIsNow("2027-03-13T05:00");
        reserve(over, "STANDARD", 1, null).andExpect(status().isConflict());
        reserve(cancelled, "STANDARD", 1, null).andExpect(status().isConflict());
        reserve(full, "STANDARD", 4, null).andExpect(status().isConflict());
        assertThat(reserve(full, "STANDARD", 4, null).andReturn().getResponse().getContentAsString())
                .contains("There are not enough seats left");
        reserve(full, "EARLY_BIRD", 1, null).andExpect(status().isConflict());
        reserve("unknown", "STANDARD", 1, null).andExpect(status().isNotFound());
        assertThat(taken(full)).isZero();
    }

    @Test
    void aRefusedReservationDoesNotUseUpTheLimitOfThePhone() throws Exception {
        String id = event(1);
        for (int i = 0; i < 5; i++) {
            reserve("10.0.0.1", null, body(id, 2, "0612345678", "key-0000-0000-000" + i))
                    .andExpect(status().isConflict());
        }

        reserve("10.0.0.1", null, body(id, 1, "0612345678", "key-0000-0000-0009")).andExpect(status().isCreated());
        assertThat(taken(id)).isEqualTo(1);
    }

    @RepeatedTest(3)
    void aDoubleClickGivesOneReservation() throws Exception {
        String id = event(2);
        String form = body(id, 2, "0612345678", "key-0000-0000-0001");

        List<Integer> answers = together(times(4, () -> code(reserve("10.0.0.1", null, form))));

        assertThat(answers).containsOnly(201);
        assertThat(mongo.findAll(Ticket.class)).hasSize(1);
        assertThat(taken(id)).isEqualTo(2);
    }

    @Test
    void theSameKeyWithAnotherOrderIsNotAnsweredWithTheOldOne() throws Exception {
        String id = event(10);
        reserve("10.0.0.1", null, body(id, 1, "0612345678", "key-0000-0000-0001")).andExpect(status().isCreated());

        reserve("10.0.0.2", null, body(id, 1, "0699999999", "key-0000-0000-0001")).andExpect(status().isConflict());
        reserve("10.0.0.1", null, body(id, 3, "0612345678", "key-0000-0000-0001")).andExpect(status().isConflict());

        assertThat(taken(id)).isEqualTo(1);
    }

    @RepeatedTest(3)
    void groupsNeverTakeMoreThanTheSeatsLeft() throws Exception {
        String id = event(10);

        List<Integer> answers = together(times(20, () -> code(reserve(id, "STANDARD", 3, null))));

        assertThat(answers).filteredOn(answer -> answer == 201).hasSize(3);
        assertThat(taken(id)).isEqualTo(9);
    }

    @Test
    void onePhoneHasFiveReservationsADay() throws Exception {
        String id = event(100);
        for (int i = 0; i < 5; i++) {
            reserve("10.0.1." + i, null, body(id, 1, "0612345678", "key-0000-0000-000" + i)).andExpect(status().isCreated());
        }

        reserve("10.0.1.9", null, body(id, 1, "+212612345678", "key-0000-0000-0009")).andExpect(status().isTooManyRequests());
        // Sending the last one again is not a new reservation.
        reserve("10.0.1.4", null, body(id, 1, "0612345678", "key-0000-0000-0004")).andExpect(status().isCreated());
        itIsNow("2027-03-11T12:00");
        reserve("10.0.1.9", null, body(id, 1, "0612345678", "key-0000-0000-0009")).andExpect(status().isCreated());
    }

    @Test
    void oneAddressHasTwentyReservationsAnHour() throws Exception {
        String id = event(100);
        for (int i = 10; i < 30; i++) {
            reserve("10.0.0.1", null, body(id, 1, "06123456" + i, "key-0000-0000-00" + i)).andExpect(status().isCreated());
        }

        reserve("10.0.0.1", null, body(id, 1, "0612345699", "key-0000-0000-0099")).andExpect(status().isTooManyRequests());
        assertThat(taken(id)).isEqualTo(20);
    }

    // The 24 hours

    @Test
    void aHoldEndsAfterADayAndItsSeatsAreFreeAgain() throws Exception {
        String id = event(4);
        String first = reserved(id, 4);
        itIsNow("2027-03-11T11:59");
        get("/api/events/public/" + id, null).andExpect(jsonPath("$.soldOut").value(true));
        reserve(id, "STANDARD", 1, null).andExpect(status().isConflict());

        itIsNow("2027-03-11T12:00");
        reserve(id, "STANDARD", 3, null).andExpect(status().isCreated());

        assertThat(statusOf(first)).isEqualTo("EXPIRED");
        assertThat(taken(id)).isEqualTo(3);
    }

    @ParameterizedTest
    @ValueSource(strings = {"/api/events/public", "/api/events/public/{id}"})
    void aPublicPageDoesNotStaySoldOutBecauseOfAnExpiredHold(String page) throws Exception {
        String id = event(4);
        reserved(id, 4);
        itIsNow("2027-03-11T12:00");

        ResultActions answer = get(page.replace("{id}", id), null).andExpect(status().isOk());

        assertThat(answer.andReturn().getResponse().getContentAsString()).contains("\"soldOut\":false");
    }

    @Test
    void aHoldNeverLastsLongerThanTheEvent() throws Exception {
        String id = event("2027-03-10", 4);

        reserve(id, "STANDARD", 1, null).andExpect(jsonPath("$.expiresAt").value("2027-03-11T05:00:00Z"));
    }

    @RepeatedTest(3)
    void expiredSeatsAreFreedOnceOnly() throws Exception {
        String id = event(10);
        reserved(id, 4);
        reserved(id, 2);
        String confirmed = reserved(id, 1);
        act(confirmed, "confirm").andExpect(status().isOk());
        itIsNow("2027-03-11T12:00");

        together(times(10, () -> code(get("/api/reservations", staff))));

        assertThat(taken(id)).isEqualTo(1);
        assertThat(statusOf(confirmed)).isEqualTo("VALID");
    }

    // The team

    @Test
    void staffFindReservations() throws Exception {
        String id = event(20);
        String reference = read(reserve("10.0.0.1", null, body(id, 2, "0612345678", "key-0000-0000-0001")
                .replace("Sara", "Lina")), "$.reference");
        reserved(id, 1);
        post("/api/tickets", staff, """
                {"eventId": "%s", "customerName": "Lina", "customerEmail": "l@test.local", "ticketType": "STANDARD",
                 "price": 150, "status": "VALID"}""".formatted(id)).andExpect(status().isCreated());

        get("/api/reservations", staff).andExpect(jsonPath("$.items", hasSize(2))).andExpect(jsonPath("$.total").value(2));
        for (String text : List.of(reference, reference.toLowerCase(), reference.substring(3), "lina", "06 12 34 56 78", "+212612345678")) {
            mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/reservations")
                            .param("q", text).param("status", "PENDING").header("Authorization", "Bearer " + staff))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.items", hasSize(1)))
                    .andExpect(jsonPath("$.items[0].reference").value(reference))
                    .andExpect(jsonPath("$.items[0].eventName").value("Nuit d'été"))
                    .andExpect(jsonPath("$.items[0].phone").value("+212612345678"))
                    .andExpect(jsonPath("$.items[0].admitted").value(0))
                    .andExpect(jsonPath("$.items[0].total").value(300));
        }
        get("/api/reservations?status=VALID", staff).andExpect(jsonPath("$.items", hasSize(0)));
        get("/api/reservations?eventId=other", staff).andExpect(jsonPath("$.items", hasSize(0)));
    }

    @Test
    void aConfirmedReservationNoLongerExpires() throws Exception {
        String id = event(4);
        String reservation = reserved(id, 4);

        act(reservation, "confirm").andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("VALID")).andExpect(jsonPath("$.expiresAt").isEmpty());
        act(reservation, "confirm").andExpect(status().isOk());
        itIsNow("2027-03-12T12:00");

        reserve(id, "STANDARD", 1, null).andExpect(status().isConflict());
        assertThat(taken(id)).isEqualTo(4);
    }

    @Test
    void aLateConfirmationNeedsFreeSeats() throws Exception {
        String id = event(4);
        String late = reserved(id, 3);
        itIsNow("2027-03-11T12:00");
        String other = reserved(id, 2);

        act(late, "confirm").andExpect(status().isConflict());
        assertThat(statusOf(late)).isEqualTo("EXPIRED");
        assertThat(taken(id)).isEqualTo(2);

        act(other, "cancel").andExpect(status().isOk());
        act(late, "confirm").andExpect(status().isOk()).andExpect(jsonPath("$.status").value("VALID"));
        assertThat(taken(id)).isEqualTo(3);
    }

    @Test
    void nothingIsConfirmedAfterTheEvent() throws Exception {
        String reservation = reserved(event("2027-03-10", 4), 1);
        itIsNow("2027-03-11T05:00");

        act(reservation, "confirm").andExpect(status().isConflict());
    }

    @RepeatedTest(3)
    void lateConfirmationsAtTheSameMomentTakeTheSeatsOnce() throws Exception {
        String id = event(10);
        String late = reserved(id, 3);
        itIsNow("2027-03-11T12:00");

        List<Integer> answers = together(times(8, () -> code(act(late, "confirm"))));

        assertThat(answers).containsOnly(200);
        assertThat(taken(id)).isEqualTo(3);
    }

    @RepeatedTest(3)
    void aCancelledReservationFreesAllItsSeatsOnce() throws Exception {
        String id = event(10);
        String pending = reserved(id, 4);
        String valid = reserved(id, 3);
        reserved(id, 1);
        act(valid, "confirm").andExpect(status().isOk());

        List<Callable<Integer>> clicks = new ArrayList<>(times(5, () -> code(act(pending, "cancel"))));
        clicks.addAll(times(5, () -> code(act(valid, "cancel"))));
        assertThat(together(clicks)).containsOnly(200);

        assertThat(taken(id)).isEqualTo(1);
        act(pending, "confirm").andExpect(status().isConflict());
    }

    // The door

    @Test
    void aGroupCanArriveInTwoParts() throws Exception {
        String id = event(10);
        String reservation = reserved(id, 4);
        admit(reservation, 1, 0).andExpect(status().isConflict());
        act(reservation, "confirm");

        admit(reservation, 3, 0).andExpect(status().isOk())
                .andExpect(jsonPath("$.admitted").value(3)).andExpect(jsonPath("$.status").value("VALID"));
        admit(reservation, 2, 3).andExpect(status().isConflict());
        act(reservation, "cancel").andExpect(status().isConflict());
        admit(reservation, 1, 3).andExpect(status().isOk())
                .andExpect(jsonPath("$.admitted").value(4)).andExpect(jsonPath("$.status").value("USED"));
        admit(reservation, 1, 4).andExpect(status().isConflict());
        act(reservation, "cancel").andExpect(status().isConflict());

        assertThat(taken(id)).isEqualTo(4);
    }

    @RepeatedTest(3)
    void twoDoorsCannotAdmitTheSameGroup() throws Exception {
        String reservation = reserved(event(10), 4);
        act(reservation, "confirm");

        List<Integer> answers = together(times(6, () -> code(admit(reservation, 2, 0))));

        assertThat(answers).containsOnlyOnce(200).filteredOn(answer -> answer != 200).containsOnly(409);
        assertThat(mongo.findById(reservation, Ticket.class)).extracting("admitted").isEqualTo(2);
    }

    @ParameterizedTest
    @CsvSource({"0, 0", "-1, 0", "7, 0", "1, -1"})
    void aWrongNumberOfPeopleIsRefused(int people, int already) throws Exception {
        String reservation = reserved(event(10), 2);
        act(reservation, "confirm");

        admit(reservation, people, already).andExpect(status().isBadRequest());
    }

    // The rest of the application

    @Test
    void cancellingAnEventCancelsItsReservations() throws Exception {
        String id = event(20);
        String pending = reserved(id, 4);
        String valid = reserved(id, 3);
        act(valid, "confirm");
        String inside = reserved(id, 5);
        act(inside, "confirm");
        admit(inside, 2, 0).andExpect(status().isOk());

        post("/api/events/" + id + "/cancel", manager, null).andExpect(status().isOk());

        assertThat(statusOf(pending)).isEqualTo("CANCELLED");
        assertThat(statusOf(valid)).isEqualTo("CANCELLED");
        assertThat(statusOf(inside)).isEqualTo("USED");
        assertThat(taken(id)).isEqualTo(5);
        act(pending, "confirm").andExpect(status().isConflict());
    }

    @Test
    void anExpiredReservationOfACancelledEventStaysExpired() throws Exception {
        String id = event(20);
        String reservation = reserved(id, 4);
        itIsNow("2027-03-11T12:00");
        post("/api/events/" + id + "/cancel", manager, null).andExpect(status().isOk());

        act(reservation, "confirm").andExpect(status().isConflict());
        assertThat(taken(id)).isZero();
    }

    @RepeatedTest(5)
    void noReservationSurvivesTheCancellationOfItsEvent() throws Exception {
        String id = event(100);
        String late = reserved(id, 2);
        itIsNow("2027-03-11T12:00");
        List<Callable<Integer>> actions = new ArrayList<>(times(15, () -> code(reserve(id, "STANDARD", 2, null))));
        actions.add(5, () -> code(act(late, "confirm")));
        actions.add(8, () -> code(post("/api/events/" + id + "/cancel", manager, null)));

        together(actions);

        assertThat(mongo.findAll(Ticket.class)).extracting(ticket -> ticket.getStatus().name())
                .containsAnyOf("CANCELLED", "EXPIRED").doesNotContain("PENDING", "VALID");
        assertThat(taken(id)).isZero();
    }

    @Test
    void theTicketsPageCannotBreakAReservation() throws Exception {
        String id = event(10);
        String reservation = reserved(id, 4);
        String ticket = """
                {"eventId": "%s", "customerName": "Sara", "customerEmail": "s@test.local", "ticketType": "STANDARD",
                 "price": 150, "status": "%s"}""";

        send(HttpMethod.PUT, "/api/tickets/" + reservation, staff, ticket.formatted(id, "CANCELLED")).andExpect(status().isConflict());
        send(HttpMethod.DELETE, "/api/tickets/" + reservation, staff, null).andExpect(status().isConflict());
        post("/api/tickets", staff, ticket.formatted(id, "PENDING")).andExpect(status().isBadRequest());
        post("/api/tickets", staff, ticket.formatted(id, "EXPIRED")).andExpect(status().isBadRequest());

        String plain = read(post("/api/tickets", staff, ticket.formatted(id, "VALID")), "$.id");
        act(plain, "cancel").andExpect(status().isNotFound());
        assertThat(taken(id)).isEqualTo(5);
    }

    @Test
    void theFiguresCountPeopleAndOnlyConfirmedMoney() throws Exception {
        String id = event(20);
        act(reserved(id, 4), "confirm");
        reserved(id, 2);

        get("/api/tickets/stats", staff)
                .andExpect(jsonPath("$.total").value(6))
                .andExpect(jsonPath("$.valid").value(4))
                .andExpect(jsonPath("$.revenue").value(600));
    }

    @Test
    void aReservationMadeWhileSignedInBelongsToTheAccount() throws Exception {
        User sara = createUser(Role.USER, "sara@test.local");
        reserve(event(10), "STANDARD", 2, tokenFor(sara)).andExpect(status().isCreated());

        get("/api/me/export", tokenFor(sara))
                .andExpect(jsonPath("$.tickets", hasSize(1)))
                .andExpect(jsonPath("$.tickets[0].quantity").value(2))
                .andExpect(jsonPath("$.tickets[0].customerPhone").isNotEmpty());

        send(HttpMethod.DELETE, "/api/users/" + sara.getId(), tokenFor(createUser(Role.ADMIN)), null)
                .andExpect(status().isNoContent());
        assertThat(mongo.getCollection("tickets").find().first())
                .doesNotContainKeys("customerPhone", "userId", "requestKey")
                .containsEntry("customerName", "Deleted customer");
    }
}
