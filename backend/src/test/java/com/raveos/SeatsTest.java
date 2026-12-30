package com.raveos;

import com.raveos.event.entity.Event;
import com.raveos.event.entity.EventStatus;
import com.raveos.ticket.entity.Ticket;
import com.raveos.ticket.entity.TicketStatus;
import com.raveos.user.entity.Role;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.HttpMethod;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The number of seats taken is always right, whatever happens at the same time. */
class SeatsTest extends IntegrationTest {

    private String staff;
    private String manager;
    private String customer;

    @BeforeEach
    void signIn() {
        staff = tokenFor(createUser(Role.STAFF));
        manager = tokenFor(createUser(Role.MANAGER));
        customer = tokenFor(createUser(Role.USER));
    }

    private static String eventBody(String status, int capacity) {
        return """
                {"name": "Night", "location": "Kenitra", "date": "%s", "startTime": "18:00", "endTime": "23:00",
                 "status": "%s", "capacity": %d, "standardPrice": 150}"""
                .formatted(LocalDate.now().plusMonths(1), status, capacity);
    }

    private String event(int capacity) throws Exception {
        return read(post("/api/events", manager, eventBody("CONFIRMED", capacity))
                .andExpect(status().isCreated()), "$.id");
    }

    private int edit(String eventId, String status, int capacity) throws Exception {
        return send(HttpMethod.PUT, "/api/events/" + eventId, manager, eventBody(status, capacity))
                .andReturn().getResponse().getStatus();
    }

    private static String ticketBody(String eventId, TicketStatus status) {
        return """
                {"eventId": "%s", "customerName": "Sara", "customerEmail": "sara@test.local",
                 "ticketType": "STANDARD", "price": 150, "status": "%s"}""".formatted(eventId, status);
    }

    private String ticket(String eventId, TicketStatus status) throws Exception {
        return read(post("/api/tickets", staff, ticketBody(eventId, status)).andExpect(status().isCreated()), "$.id");
    }

    private int change(String ticketId, String eventId, TicketStatus status) throws Exception {
        return send(HttpMethod.PUT, "/api/tickets/" + ticketId, staff, ticketBody(eventId, status))
                .andReturn().getResponse().getStatus();
    }

    private int book(String eventId) throws Exception {
        return post("/api/tickets/public", customer, """
                {"eventId": "%s", "ticketType": "STANDARD"}""".formatted(eventId))
                .andReturn().getResponse().getStatus();
    }

    private int taken(String eventId) throws Exception {
        return read(get("/api/events/" + eventId, staff).andExpect(status().isOk()), "$.enrolled");
    }

    private TicketStatus statusOf(String ticketId) {
        return mongo.findById(ticketId, Ticket.class).getStatus();
    }

    /** Starts everything at the same moment and gives the answers. */
    private static List<Integer> together(List<Callable<Integer>> actions) throws Exception {
        CountDownLatch start = new CountDownLatch(1);
        try (Pool pool = new Pool(actions.size())) {
            List<Future<Integer>> answers = new ArrayList<>();
            for (Callable<Integer> action : actions) {
                answers.add(pool.threads.submit(() -> {
                    start.await();
                    return action.call();
                }));
            }
            start.countDown();
            List<Integer> results = new ArrayList<>();
            for (Future<Integer> answer : answers) {
                results.add(answer.get());
            }
            return results;
        }
    }

    private record Pool(ExecutorService threads) implements AutoCloseable {
        Pool(int size) {
            this(Executors.newFixedThreadPool(size));
        }

        @Override
        public void close() {
            threads.shutdownNow();
        }
    }

    private static List<Callable<Integer>> times(int count, Callable<Integer> action) {
        return IntStream.range(0, count).mapToObj(i -> action).toList();
    }

    @RepeatedTest(3)
    void fiftyRequestsForTheLastSeatGiveOneTicket() throws Exception {
        String id = event(1);

        List<Integer> answers = together(times(50, () -> book(id)));

        assertThat(answers).containsOnlyOnce(201).filteredOn(answer -> answer != 201).hasSize(49).containsOnly(409);
        assertThat(mongo.findAll(Ticket.class)).hasSize(1);
        assertThat(taken(id)).isEqualTo(1);
    }

    @Test
    void aTicketThatMovesFreesItsSeatOnTheOldEvent() throws Exception {
        String first = event(5);
        String second = event(5);
        String ticket = ticket(first, TicketStatus.VALID);

        assertThat(change(ticket, second, TicketStatus.VALID)).isEqualTo(200);

        assertThat(taken(first)).isZero();
        assertThat(taken(second)).isEqualTo(1);
    }

    @Test
    void aTicketCannotMoveToAFullEvent() throws Exception {
        String first = event(5);
        String full = event(1);
        String ticket = ticket(first, TicketStatus.VALID);
        ticket(full, TicketStatus.VALID);

        assertThat(change(ticket, full, TicketStatus.VALID)).isEqualTo(409);

        assertThat(taken(first)).isEqualTo(1);
        assertThat(taken(full)).isEqualTo(1);
        assertThat(mongo.findById(ticket, Ticket.class).getEventId()).isEqualTo(first);
    }

    @RepeatedTest(3)
    void aTicketMovedByManyPeopleAtOnceKeepsEveryCountRight() throws Exception {
        String first = event(50);
        String second = event(50);
        String ticket = ticket(first, TicketStatus.VALID);

        together(times(12, () -> change(ticket, second, TicketStatus.VALID)));

        assertThat(taken(first)).isZero();
        assertThat(taken(second)).isEqualTo(1);
    }

    @Test
    void aCancelledTicketFreesItsSeatOnceOnly() throws Exception {
        String id = event(5);
        String ticket = ticket(id, TicketStatus.VALID);
        ticket(id, TicketStatus.VALID);

        List<Integer> answers = together(times(10, () ->
                send(HttpMethod.DELETE, "/api/tickets/" + ticket, staff, null).andReturn().getResponse().getStatus()));

        assertThat(answers).containsOnly(200);
        assertThat(taken(id)).isEqualTo(1);
    }

    @Test
    void changingTheStatusOfATicketTakesOrFreesASeat() throws Exception {
        String id = event(1);
        String ticket = ticket(id, TicketStatus.CANCELLED);
        assertThat(taken(id)).isZero();

        assertThat(change(ticket, id, TicketStatus.VALID)).isEqualTo(200);
        assertThat(taken(id)).isEqualTo(1);
        assertThat(change(ticket, id, TicketStatus.USED)).isEqualTo(200);
        assertThat(taken(id)).isEqualTo(1);
        assertThat(change(ticket, id, TicketStatus.CANCELLED)).isEqualTo(200);
        assertThat(taken(id)).isZero();

        ticket(id, TicketStatus.VALID);
        assertThat(change(ticket, id, TicketStatus.VALID)).isEqualTo(409);
        assertThat(statusOf(ticket)).isEqualTo(TicketStatus.CANCELLED);
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    void cancellingAnEventCancelsItsTickets(boolean withTheButton) throws Exception {
        String id = event(5);
        String valid = ticket(id, TicketStatus.VALID);
        String used = ticket(id, TicketStatus.USED);
        String other = ticket(event(5), TicketStatus.VALID);

        if (withTheButton) {
            post("/api/events/" + id + "/cancel", manager, null).andExpect(status().isOk())
                    .andExpect(jsonPath("$.enrolled").value(1));
        } else {
            assertThat(edit(id, "CANCELLED", 5)).isEqualTo(200);
        }

        assertThat(statusOf(valid)).isEqualTo(TicketStatus.CANCELLED);
        assertThat(statusOf(used)).isEqualTo(TicketStatus.USED);
        assertThat(statusOf(other)).isEqualTo(TicketStatus.VALID);
        assertThat(taken(id)).isEqualTo(1);
        post("/api/tickets", staff, ticketBody(id, TicketStatus.VALID)).andExpect(status().isConflict());
    }

    @RepeatedTest(5)
    void noTicketSurvivesTheCancellationOfItsEvent() throws Exception {
        String id = event(100);
        List<Callable<Integer>> actions = new ArrayList<>(times(20, () -> book(id)));
        actions.add(10, () -> post("/api/events/" + id + "/cancel", manager, null)
                .andReturn().getResponse().getStatus());

        together(actions);

        assertThat(mongo.findAll(Ticket.class)).extracting(Ticket::getStatus)
                .allMatch(status -> status == TicketStatus.CANCELLED);
        assertThat(taken(id)).isZero();
    }

    @RepeatedTest(3)
    void editingAnEventDuringTheSalesKeepsTheCount() throws Exception {
        String id = event(100);
        List<Callable<Integer>> actions = new ArrayList<>(times(20, () -> book(id)));
        actions.addAll(times(10, () -> edit(id, "CONFIRMED", 100)));

        assertThat(together(actions)).containsOnly(200, 201);

        assertThat(taken(id)).isEqualTo(20);
    }

    @Test
    void theCapacityCannotGoBelowTheSeatsTaken() throws Exception {
        String id = event(5);
        ticket(id, TicketStatus.VALID);
        ticket(id, TicketStatus.VALID);

        assertThat(edit(id, "CONFIRMED", 1)).isEqualTo(409);
        assertThat(edit(id, "CONFIRMED", 2)).isEqualTo(200);
    }

    @Test
    void anEventWithTicketsCannotBeDeleted() throws Exception {
        String id = event(5);
        ticket(id, TicketStatus.VALID);

        send(HttpMethod.DELETE, "/api/events/" + id, manager, null).andExpect(status().isConflict());
        post("/api/events/" + id + "/cancel", manager, null).andExpect(status().isOk());
        send(HttpMethod.DELETE, "/api/events/" + id, manager, null).andExpect(status().isConflict());

        get("/api/events/" + id, manager).andExpect(status().isOk());
    }

    @Test
    void anEventSavedBeforeTheCounterIsCountedFromItsTickets() throws Exception {
        Event old = mongo.save(Event.builder().name("Old").date(LocalDate.now().plusDays(20))
                .startTime(LocalTime.of(20, 0)).endTime(LocalTime.of(23, 0)).capacity(3)
                .standardPrice(BigDecimal.TEN).status(EventStatus.CONFIRMED).build());
        Ticket first = null;
        for (TicketStatus status : TicketStatus.values()) {
            Ticket saved = mongo.save(Ticket.builder().eventId(old.getId()).ticketType("STANDARD").status(status)
                    .createdAt(Instant.now()).build());
            first = first == null ? saved : first;
        }

        // The first thing that happens is a cancellation: it must not be counted twice.
        send(HttpMethod.DELETE, "/api/tickets/" + first.getId(), staff, null).andExpect(status().isOk());

        assertThat(taken(old.getId())).isEqualTo(1);
        assertThat(together(times(10, () -> book(old.getId())))).filteredOn(answer -> answer == 201).hasSize(2);
    }

    @Test
    void theAttendanceTypedByManagersIsNotTheNumberOfTickets() throws Exception {
        String id = event(100);
        String withAttendance = eventBody("CONFIRMED", 100).replace("\"capacity\"", "\"actualAttendance\": 40, \"capacity\"");
        send(HttpMethod.PUT, "/api/events/" + id, manager, withAttendance).andExpect(status().isOk());

        ticket(id, TicketStatus.VALID);

        get("/api/events/" + id, manager)
                .andExpect(jsonPath("$.actualAttendance").value(40))
                .andExpect(jsonPath("$.enrolled").value(1));
    }
}
