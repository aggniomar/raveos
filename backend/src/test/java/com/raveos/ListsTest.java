package com.raveos;

import com.raveos.activity.entity.Activity;
import com.raveos.artist.entity.Artist;
import com.raveos.artistrequest.entity.ArtistBookingRequest;
import com.raveos.artistrequest.entity.ArtistBookingRequestStatus;
import com.raveos.booking.entity.Booking;
import com.raveos.booking.entity.BookingStatus;
import com.raveos.event.entity.Event;
import com.raveos.event.entity.EventStatus;
import com.raveos.ticket.entity.Ticket;
import com.raveos.ticket.entity.TicketStatus;
import com.raveos.user.entity.Role;
import com.raveos.user.entity.User;
import org.bson.Document;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Long lists come in pages, and a longer list does not mean more questions to the database. */
class ListsTest extends IntegrationTest {

    private static final Instant NOON = Instant.parse("2026-12-01T12:00:00Z");

    private String admin;

    @BeforeEach
    void signIn() {
        admin = tokenFor(createUser(Role.ADMIN));
    }

    private Event event(String name) {
        return mongo.save(Event.builder().name(name).date(LocalDate.now().plusDays(20)).location("Kenitra")
                .startTime(LocalTime.of(20, 0)).endTime(LocalTime.of(23, 0)).capacity(500)
                .status(EventStatus.CONFIRMED).build());
    }

    private void ticket(Event event, String name, String type, TicketStatus status, int minute) {
        mongo.save(Ticket.builder().eventId(event.getId()).customerName(name)
                .customerEmail(name.toLowerCase().replace(' ', '_') + "@test.local").ticketType(type)
                .price(new BigDecimal("100.50")).status(status).createdAt(NOON.plus(Duration.ofMinutes(minute)))
                .build());
    }

    private List<String> names(String path, String field) throws Exception {
        return read(get(path, admin).andExpect(status().isOk()), "$.items[*]." + field);
    }

    @Test
    void ticketsComeInPagesTheNewestFirst() throws Exception {
        Event night = event("Night");
        for (int i = 1; i <= 7; i++) {
            ticket(night, "Guest " + i, "STANDARD", TicketStatus.VALID, i);
        }

        assertThat(names("/api/tickets?size=3", "customerName")).containsExactly("Guest 7", "Guest 6", "Guest 5");
        assertThat(names("/api/tickets?size=3&page=2", "customerName")).containsExactly("Guest 1");
        get("/api/tickets?size=3&page=1", admin)
                .andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.size").value(3))
                .andExpect(jsonPath("$.total").value(7));
    }

    @Test
    void ticketsAreSearchedInTheWholeList() throws Exception {
        Event night = event("Techno Night");
        Event other = event("Other");
        ticket(night, "Sara Alami", "VIP", TicketStatus.VALID, 1);
        ticket(other, "Ali", "EARLY_BIRD", TicketStatus.VALID, 2);
        ticket(other, "Omar", "STANDARD", TicketStatus.CANCELLED, 3);

        assertThat(names("/api/tickets?q=alami", "customerName")).containsExactly("Sara Alami");
        assertThat(names("/api/tickets?q=ALI@test", "customerName")).containsExactly("Ali");
        assertThat(names("/api/tickets?q=techno", "customerName")).containsExactly("Sara Alami");
        assertThat(names("/api/tickets?q=early bird", "customerName")).containsExactly("Ali");
        assertThat(names("/api/tickets?q=.*", "customerName")).isEmpty();
        assertThat(names("/api/tickets?status=CANCELLED&eventId=" + other.getId(), "customerName"))
                .containsExactly("Omar");
        assertThat(names("/api/tickets?q=ali&status=CANCELLED", "customerName")).isEmpty();
    }

    @Test
    void nightsAreSearchedByNameAndPlace() throws Exception {
        event("Atlas");
        Event other = event("Closing");
        other.setLocation("Rabat (Agdal)");
        mongo.save(other);

        for (String status : List.of("", "&status=CONFIRMED")) {
            assertThat(nights("/api/events?q=atl" + status)).containsExactly("Atlas");
            assertThat(nights("/api/events?q=RABAT" + status)).containsExactly("Closing");
            assertThat(nights("/api/events?q=(agdal)" + status)).containsExactly("Closing");
        }
        assertThat(nights("/api/events?q=rabat&status=CANCELLED")).isEmpty();
    }

    private List<String> nights(String path) throws Exception {
        return read(get(path, admin).andExpect(status().isOk()), "$[*].name");
    }

    @Test
    void theTicketFiguresCoverEveryPage() throws Exception {
        get("/api/tickets/stats", admin).andExpect(jsonPath("$.total").value(0)).andExpect(jsonPath("$.revenue").value(0));
        Event night = event("Night");
        ticket(night, "A", "VIP", TicketStatus.VALID, 1);
        ticket(night, "B", "VIP", TicketStatus.VALID, 2);
        ticket(night, "C", "VIP", TicketStatus.USED, 3);
        ticket(night, "D", "VIP", TicketStatus.CANCELLED, 4);

        get("/api/tickets/stats", admin)
                .andExpect(jsonPath("$.total").value(4))
                .andExpect(jsonPath("$.valid").value(2))
                .andExpect(jsonPath("$.used").value(1))
                .andExpect(jsonPath("$.revenue").value(301.5));
    }

    @Test
    void deletionRequestsAreOnTheFirstPageOfTheUsers() throws Exception {
        for (int i = 1; i <= 5; i++) {
            createUser(Role.USER, "user" + i + "@test.local");
        }
        askedForDeletion("recent@test.local", 2);
        askedForDeletion("late@test.local", 31);

        assertThat(names("/api/users?size=3", "email"))
                .containsExactly("late@test.local", "recent@test.local", "admin@test.local");
        assertThat(names("/api/users?size=3&page=1", "email"))
                .containsExactly("user1@test.local", "user2@test.local", "user3@test.local");
        get("/api/users?q=USER3@", admin).andExpect(jsonPath("$.total").value(1));
        get("/api/users?q=.*", admin).andExpect(jsonPath("$.total").value(0));
    }

    private void askedForDeletion(String email, int daysAgo) {
        User user = createUser(Role.USER, email);
        user.setDeletionRequestedAt(Instant.now().minus(Duration.ofDays(daysAgo)));
        mongo.save(user);
    }

    @Test
    void artistRequestsAndActivityComeInPages() throws Exception {
        User artist = createUser(Role.ARTIST);
        Artist listing = mongo.save(Artist.builder().userId(artist.getId()).name("Sara").build());
        for (int i = 1; i <= 4; i++) {
            Instant when = NOON.plus(Duration.ofMinutes(i));
            mongo.save(ArtistBookingRequest.builder().customerName("Guest " + i).artistId(listing.getId())
                    .status(ArtistBookingRequestStatus.PENDING).createdAt(when).build());
            mongo.save(Activity.builder().title("Action " + i).createdAt(when).build());
        }

        assertThat(names("/api/artist-booking-requests?size=3", "customerName"))
                .containsExactly("Guest 4", "Guest 3", "Guest 2");
        assertThat(names("/api/activities?size=3&page=1", "title")).containsExactly("Action 1");
        get("/api/artist-booking-requests/inbox?size=3&page=1", tokenFor(artist))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.total").value(4));
    }

    @ParameterizedTest
    @CsvSource({"page=-1&size=0, 0, 1", "size=100000, 0, 100", "'', 0, 25"})
    void aPageIsNeverTooLong(String asked, int page, int size) throws Exception {
        get("/api/tickets?" + asked, admin).andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(page)).andExpect(jsonPath("$.size").value(size));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/api/events", "/api/events/public", "/api/bookings"})
    void aLongerListDoesNotReadTheDatabaseMoreOften(String path) throws Exception {
        booking("First");
        get(path, admin);
        int withOne = readsFor(path, admin);
        for (int i = 0; i < 8; i++) {
            booking("Night " + i);
        }
        get(path, admin);

        assertThat(readsFor(path, admin)).isEqualTo(withOne);
    }

    private void booking(String name) {
        Artist artist = mongo.save(Artist.builder().name(name).build());
        mongo.save(Booking.builder().eventId(event(name).getId()).artistId(artist.getId())
                .status(BookingStatus.CONFIRMED).build());
    }

    @Test
    void aBookingStillShowsItsEventAndArtist() throws Exception {
        booking("Night");
        mongo.save(Booking.builder().eventId("gone").artistId("gone").status(BookingStatus.PENDING).build());

        get("/api/bookings", admin)
                .andExpect(jsonPath("$[0].event.name").value("Night"))
                .andExpect(jsonPath("$[0].artist.name").value("Night"))
                .andExpect(jsonPath("$[1].event").isEmpty())
                .andExpect(jsonPath("$[1].artist").isEmpty());
    }

    @ParameterizedTest
    @CsvSource({"tickets, eventId", "tickets, userId", "tickets, reference", "tickets, requestKey", "tickets, status", "bookings, eventId", "bookings, artistId",
            "artist_booking_requests, userId", "artist_booking_requests, artistId", "events, date",
            "artists, userId", "artist_applications, userId", "activities, createdAt"})
    void whatPagesSearchByHasAnIndex(String collection, String field) {
        assertThat(mongo.getCollection(collection).listIndexes())
                .extracting(index -> index.get("key", Document.class).keySet().iterator().next()).contains(field);
    }
}
