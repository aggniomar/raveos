package com.raveos;

import com.raveos.user.entity.Role;
import org.bson.Document;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.ResultActions;

import java.time.Instant;
import java.util.Date;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Friday 12 March 2027 is the date of the night in most tests. */
class NightEventsTest extends IntegrationTest {

    private String manager;
    private String customer;

    @BeforeEach
    void signIn() {
        itIsNow("2027-03-10T12:00");
        manager = tokenFor(createUser(Role.MANAGER));
        customer = tokenFor(createUser(Role.USER));
    }

    private ResultActions sendEvent(String name, String date, String start, String end, String equipment)
            throws Exception {
        return post("/api/events", manager, """
                {"name": "%s", "location": "Kenitra", "date": "%s", "startTime": "%s", "endTime": "%s",
                 "status": "CONFIRMED", "capacity": 200, "equipment": [%s]}"""
                .formatted(name, date, start, end, equipment));
    }

    private String createEvent(String name, String date, String start, String end) throws Exception {
        return read(sendEvent(name, date, start, end, "").andExpect(status().isCreated()), "$.id");
    }

    private String createArtist() throws Exception {
        return read(post("/api/artists", manager, """
                {"name": "DJ Test", "stageName": "DJ Test", "genre": "Techno", "status": "AVAILABLE",
                 "bookingPrice": 1000}""").andExpect(status().isCreated()), "$.id");
    }

    private ResultActions bookArtist(String eventId, String artistId, String date) throws Exception {
        return post("/api/bookings", manager, """
                {"eventId": "%s", "artistId": "%s", "bookingDate": "%s", "status": "CONFIRMED", "amount": 1000}"""
                .formatted(eventId, artistId, date));
    }

    private String createSpeakers(int quantity) throws Exception {
        return read(post("/api/equipment", manager, """
                {"name": "Speaker", "category": "Speakers", "quantity": %d, "availableQuantity": %d,
                 "status": "AVAILABLE"}""".formatted(quantity, quantity)).andExpect(status().isCreated()), "$.id");
    }

    private static String need(String equipmentId, int quantity) {
        return """
                {"equipmentId": "%s", "quantity": %d}""".formatted(equipmentId, quantity);
    }

    @Test
    void aNightThatEndsAfterMidnightIsAccepted() throws Exception {
        sendEvent("Night", "2027-03-12", "22:00", "05:00", "")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.date").value("2027-03-12"))
                .andExpect(jsonPath("$.endTime").value("05:00:00"));
    }

    @Test
    void theSameStartAndEndTimeIsRefused() throws Exception {
        sendEvent("Night", "2027-03-12", "22:00", "22:00", "")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Start and end time cannot be the same"));
    }

    @Test
    void anArtistPlayingUntilFiveCannotBeBookedAtThree() throws Exception {
        String artist = createArtist();
        String night = createEvent("Night", "2027-03-12", "22:00", "05:00");
        String early = createEvent("Early", "2027-03-13", "03:00", "08:00");
        String nextNight = createEvent("Next night", "2027-03-13", "22:00", "05:00");
        bookArtist(night, artist, "2027-03-12").andExpect(status().isCreated());

        bookArtist(early, artist, "2027-03-13").andExpect(status().isConflict());
        bookArtist(nextNight, artist, "2027-03-13").andExpect(status().isCreated());
    }

    private ResultActions change(String eventId, String date, String start, String end, String state) throws Exception {
        return send(HttpMethod.PUT, "/api/events/" + eventId, manager, """
                {"name": "Changed", "location": "Kenitra", "date": "%s", "startTime": "%s", "endTime": "%s",
                 "status": "%s", "capacity": 200}""".formatted(date, start, end, state));
    }

    @Test
    void anEventCannotMoveToANightWhenItsArtistPlaysElsewhere() throws Exception {
        String artist = createArtist();
        String night = createEvent("Night", "2027-03-12", "22:00", "05:00");
        String other = createEvent("Other", "2027-03-19", "22:00", "05:00");
        bookArtist(night, artist, "2027-03-12").andExpect(status().isCreated());
        bookArtist(other, artist, "2027-03-19").andExpect(status().isCreated());

        change(other, "2027-03-13", "03:00", "08:00", "CONFIRMED").andExpect(status().isConflict());
        get("/api/events/" + other, manager).andExpect(jsonPath("$.date").value("2027-03-19"));
        change(other, "2027-03-13", "22:00", "05:00", "CONFIRMED").andExpect(status().isOk());
        change(night, "2027-03-12", "21:00", "04:00", "CONFIRMED").andExpect(status().isOk());
    }

    @Test
    void aCancelledEventCannotReopenWhenItsArtistNowPlaysElsewhere() throws Exception {
        String artist = createArtist();
        String cancelled = createEvent("Cancelled", "2027-03-12", "22:00", "05:00");
        bookArtist(cancelled, artist, "2027-03-12").andExpect(status().isCreated());
        post("/api/events/" + cancelled + "/cancel", manager, null).andExpect(status().isOk());
        String night = createEvent("Night", "2027-03-12", "22:00", "05:00");
        bookArtist(night, artist, "2027-03-12").andExpect(status().isCreated());

        change(cancelled, "2027-03-12", "22:00", "05:00", "CONFIRMED").andExpect(status().isConflict());
        change(cancelled, "2027-03-12", "22:00", "05:00", "CANCELLED").andExpect(status().isOk());
    }

    @Test
    void equipmentUsedUntilFiveIsNotFreeAtThree() throws Exception {
        String speaker = createSpeakers(2);
        sendEvent("Night", "2027-03-12", "22:00", "05:00", need(speaker, 2)).andExpect(status().isCreated());

        sendEvent("Early", "2027-03-13", "03:00", "08:00", need(speaker, 1)).andExpect(status().isConflict());
        sendEvent("Next night", "2027-03-13", "22:00", "05:00", need(speaker, 2)).andExpect(status().isCreated());
    }

    @Test
    void equipmentIsNotSharedByTwoEventsOfTheSameDate() throws Exception {
        String speaker = createSpeakers(2);
        sendEvent("Afternoon", "2027-03-12", "14:00", "18:00", need(speaker, 2)).andExpect(status().isCreated());

        sendEvent("Night", "2027-03-12", "22:00", "05:00", need(speaker, 1)).andExpect(status().isConflict());
    }

    @Test
    void equipmentStaysInUseUntilTheNightEnds() throws Exception {
        String speaker = createSpeakers(2);
        sendEvent("Night", "2027-03-12", "22:00", "05:00", need(speaker, 2)).andExpect(status().isCreated());

        itIsNow("2027-03-13T04:59");
        get("/api/equipment/" + speaker, manager)
                .andExpect(jsonPath("$.status").value("IN_USE"))
                .andExpect(jsonPath("$.occupancies[0].startsAt").value("2027-03-12T22:00:00"))
                .andExpect(jsonPath("$.occupancies[0].endsAt").value("2027-03-13T05:00:00"));
        itIsNow("2027-03-13T05:00");
        get("/api/equipment/" + speaker, manager).andExpect(jsonPath("$.status").value("AVAILABLE"));
    }

    @Test
    void aNightStaysVisibleUntilItReallyEnds() throws Exception {
        createEvent("Night", "2027-03-12", "22:00", "05:00");

        itIsNow("2027-03-13T01:00");
        get("/api/events/public", customer).andExpect(jsonPath("$[0].name").value("Night"));
        get("/api/dashboard/stats", manager).andExpect(jsonPath("$.upcomingEvents").value(1));

        itIsNow("2027-03-13T05:00");
        get("/api/events/public", customer).andExpect(jsonPath("$.length()").value(0));
        get("/api/dashboard/stats", manager).andExpect(jsonPath("$.upcomingEvents").value(0));
    }

    @Test
    void anEventThatEndedThisAfternoonIsNoLongerUpcoming() throws Exception {
        createEvent("Afternoon", "2027-03-12", "14:00", "18:00");

        itIsNow("2027-03-12T18:00");
        get("/api/events/public", customer).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void anArtistRequestForYesterdayIsRefusedAtHalfPastMidnight() throws Exception {
        String artist = createArtist();
        String request = """
                {"artistId": "%s", "eventType": "Party", "eventDate": "%s", "location": "Kenitra",
                 "description": "A private party for thirty friends.", "contactEmail": "sara@test.local"}""";

        itIsNow("2027-03-13T00:30");
        post("/api/artist-booking-requests", customer, request.formatted(artist, "2027-03-12"))
                .andExpect(status().isBadRequest());
        post("/api/artist-booking-requests", customer, request.formatted(artist, "2027-03-13"))
                .andExpect(status().isCreated());
    }

    @Test
    void aDateIsSavedTheSameWhateverTheTimeZoneOfTheServer() throws Exception {
        createEvent("Night", "2027-03-12", "22:00", "05:00");

        Document saved = mongo.getCollection("events").find().first();
        assertThat(saved.getDate("date")).isEqualTo(Date.from(Instant.parse("2027-03-12T00:00:00Z")));
        assertThat(saved.getDate("startTime")).isEqualTo(Date.from(Instant.parse("1970-01-01T22:00:00Z")));
    }

    @Test
    void aDateSavedBeforeTheClockChangeKeepsItsDay() throws Exception {
        String id = createEvent("Night", "2027-03-12", "22:00", "05:00");
        // How the application saved 12 March while Morocco was one hour ahead of GMT.
        mongo.getCollection("events").updateMany(new Document(), new Document("$set",
                new Document("date", Date.from(Instant.parse("2027-03-11T23:00:00Z")))));

        get("/api/events/" + id, manager).andExpect(jsonPath("$.date").value("2027-03-12"));
        itIsNow("2027-03-13T01:00");
        get("/api/events/public", customer).andExpect(jsonPath("$[0].date").value("2027-03-12"));
        send(HttpMethod.DELETE, "/api/events/" + id, manager, null).andExpect(status().isNoContent());
    }
}
