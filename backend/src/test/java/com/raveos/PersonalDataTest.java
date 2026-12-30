package com.raveos;

import com.raveos.activity.entity.Activity;
import com.raveos.artist.entity.Artist;
import com.raveos.artist.entity.ArtistStatus;
import com.raveos.artistapplication.entity.ArtistApplication;
import com.raveos.artistapplication.entity.ArtistApplicationStatus;
import com.raveos.artistrequest.entity.ArtistBookingRequest;
import com.raveos.artistrequest.entity.ArtistBookingRequestStatus;
import com.raveos.event.entity.Event;
import com.raveos.event.entity.EventStatus;
import com.raveos.ticket.entity.Ticket;
import com.raveos.ticket.entity.TicketStatus;
import com.raveos.user.entity.Role;
import com.raveos.user.entity.User;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class PersonalDataTest extends IntegrationTest {

    private Event savedEvent() {
        return mongo.save(Event.builder().name("Night").date(LocalDate.now().plusDays(20))
                .startTime(LocalTime.of(20, 0)).endTime(LocalTime.of(23, 0)).capacity(50)
                .standardPrice(BigDecimal.TEN).status(EventStatus.CONFIRMED).build());
    }

    private void bookedTicket(User user) throws Exception {
        reserve(savedEvent().getId(), "STANDARD", 1, tokenFor(user)).andExpect(status().isCreated());
    }

    private Ticket staffTicket(String email) {
        return mongo.save(Ticket.builder().eventId("e1").customerName("Sara").customerEmail(email)
                .ticketType("STANDARD").price(BigDecimal.TEN).status(TicketStatus.VALID)
                .createdAt(Instant.now()).build());
    }

    private String upload(String token) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(4, 4, BufferedImage.TYPE_INT_RGB), "png", out);
        return read(mvc.perform(multipart("/api/uploads")
                .file(new MockMultipartFile("file", "photo.png", "image/png", out.toByteArray()))
                .header("Authorization", "Bearer " + token)).andExpect(status().isCreated()), "$.url");
    }

    private Artist listing(User user, String imageUrl) {
        return mongo.save(Artist.builder().userId(user.getId()).name(user.getName()).stageName("DJ Sara")
                .email(user.getEmail()).phone("0600000000").genre("Techno").imageUrl(imageUrl)
                .status(ArtistStatus.AVAILABLE).bookingPrice(BigDecimal.TEN).build());
    }

    private ArtistApplication application(User user, String imageUrl) {
        return mongo.save(ArtistApplication.builder().userId(user.getId()).userName(user.getName())
                .userEmail(user.getEmail()).phone("0600000000").stageName("DJ Sara").imageUrl(imageUrl)
                .status(ArtistApplicationStatus.APPROVED).decidedBy("manager@test.local")
                .createdAt(Instant.now()).build());
    }

    private void delete(User user) throws Exception {
        send(HttpMethod.DELETE, "/api/users/" + user.getId(), tokenFor(createUser(Role.ADMIN)), null)
                .andExpect(status().isNoContent());
    }

    @Test
    void someoneWhoTakesTheEmailOfAnotherPersonSeesNoneOfTheirTickets() throws Exception {
        User sara = createUser(Role.USER, "sara@test.local");
        bookedTicket(sara);
        staffTicket("sara@test.local");
        sara.setEmail("sara-new@test.local");
        mongo.save(sara);
        User eve = createUser(Role.USER, "sara@test.local");

        get("/api/me/export", tokenFor(eve)).andExpect(jsonPath("$.tickets", hasSize(0)));
        get("/api/me/export", tokenFor(sara)).andExpect(jsonPath("$.tickets", hasSize(1)));

        delete(eve);
        assertThat(mongo.findAll(Ticket.class)).extracting(Ticket::getCustomerName)
                .containsOnly("Sara", "Sara Alami");
    }

    @Test
    void aTicketGivenToAnotherPersonLeavesTheAccount() throws Exception {
        User sara = createUser(Role.USER, "sara@test.local");
        Ticket ticket = staffTicket("sara@test.local");
        ticket.setUserId(sara.getId());
        ticket.setEventId(savedEvent().getId());
        String id = mongo.save(ticket).getId();
        String change = """
                {"eventId": "%s", "customerName": "Someone", "customerEmail": "%s", "ticketType": "STANDARD",
                 "price": 10, "status": "VALID"}""";
        String event = mongo.findById(id, Ticket.class).getEventId();
        String staff = tokenFor(createUser(Role.STAFF));

        send(HttpMethod.PUT, "/api/tickets/" + id, staff, change.formatted(event, "Sara@test.local"))
                .andExpect(status().isOk());
        get("/api/me/export", tokenFor(sara)).andExpect(jsonPath("$.tickets", hasSize(1)));
        send(HttpMethod.PUT, "/api/tickets/" + id, staff, change.formatted(event, "friend@test.local"))
                .andExpect(status().isOk());
        get("/api/me/export", tokenFor(sara)).andExpect(jsonPath("$.tickets", hasSize(0)));
    }

    @Test
    void onlyAnAdministratorChangesAnEmail() throws Exception {
        User sara = createUser(Role.USER, "sara@test.local");

        send(HttpMethod.PUT, "/api/me/profile", tokenFor(sara), """
                {"name": "Sara B", "email": "other@test.local", "marketingConsent": true}""")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.name").value("Sara B"))
                .andExpect(jsonPath("$.user.email").value("sara@test.local"));

        send(HttpMethod.PUT, "/api/users/" + sara.getId(), tokenFor(createUser(Role.ADMIN)), """
                {"email": "other@test.local"}""")
                .andExpect(jsonPath("$.email").value("other@test.local"));
    }

    @Test
    void theExportHoldsTheArtistApplicationAndListing() throws Exception {
        User sara = createUser(Role.ARTIST);
        listing(sara, null);
        application(sara, null);

        get("/api/me/export", tokenFor(sara))
                .andExpect(jsonPath("$.artistListing.phone").value("0600000000"))
                .andExpect(jsonPath("$.artistApplications", hasSize(1)))
                .andExpect(jsonPath("$.artistApplications[0].stageName").value("DJ Sara"))
                .andExpect(jsonPath("$.artistApplications[0].decidedBy").isEmpty());
        get("/api/me/export", tokenFor(createUser(Role.USER)))
                .andExpect(jsonPath("$.artistListing").isEmpty())
                .andExpect(jsonPath("$.artistApplications", hasSize(0)));
    }

    @Test
    void deletingAnAccountLeavesNoPersonalData() throws Exception {
        User sara = createUser(Role.ARTIST, "sara@test.local");
        sara.setName("Sara Alami");
        mongo.save(sara);
        String picture = upload(tokenFor(sara));
        listing(sara, picture);
        application(sara, picture);
        bookedTicket(sara);
        mongo.save(ArtistBookingRequest.builder().userId(sara.getId()).customerName("Sara Alami")
                .contactEmail("sara@test.local").location("Sara's home").description("Call Sara")
                .managerMessage("Hello Sara").artistName("DJ Other").status(ArtistBookingRequestStatus.CONFIRMED)
                .createdAt(Instant.now()).build());
        mongo.save(Activity.builder().type("USER").actorId(sara.getId()).actorName("Sara Alami")
                .title("Updated personal profile for \"Sara Alami\"").createdAt(Instant.now()).build());
        mongo.save(Activity.builder().type("ARTIST_APPLICATION").actorId("manager").actorName("Manager")
                .title("Artist application from \"Sara Alami\" (DJ Sara)").createdAt(Instant.now()).build());
        mongo.save(Activity.builder().type("EVENT").actorId("manager").actorName("Manager")
                .title("Created event \"DJ Sara\"").createdAt(Instant.now()).build());

        delete(sara);

        get(picture, null).andExpect(status().isNotFound());
        assertThat(mongo.findAll(Ticket.class)).singleElement()
                .extracting(Ticket::getUserId, Ticket::getCustomerEmail).containsOnlyNulls();
        for (String collection : mongo.getCollectionNames()) {
            if (!collection.equals("events")) {
                assertThat(mongo.getCollection(collection).find()).allSatisfy(saved ->
                        assertThat(saved.toJson().replace("Created event \\\"DJ Sara\\\"", ""))
                                .doesNotContain("Sara", "sara@", "0600000000", sara.getId()));
            }
        }
        assertThat(mongo.findAll(Activity.class)).extracting(Activity::getTitle)
                .contains("Created event \"DJ Sara\"");
    }

    @Test
    void deletingAStaffAccountRemovesTheirEmailFromDecisions() throws Exception {
        User manager = createUser(Role.MANAGER);
        application(createUser(Role.USER), null);

        delete(manager);

        assertThat(mongo.findAll(ArtistApplication.class)).singleElement()
                .extracting(ArtistApplication::getDecidedBy).isNull();
    }

    @Test
    void aPictureUsedElsewhereIsKept() throws Exception {
        String picture = upload(tokenFor(createUser(Role.MANAGER)));
        Event event = savedEvent();
        event.setImageUrls(List.of(picture));
        mongo.save(event);
        User eve = createUser(Role.ARTIST);
        listing(eve, picture);

        delete(eve);

        get(picture, null).andExpect(status().isOk());
    }

    @Test
    void anArtistWhoChangesOrRemovesTheirListingLeavesNoOldPicture() throws Exception {
        User sara = createUser(Role.ARTIST);
        String token = tokenFor(sara);
        String first = upload(token);
        String second = upload(token);
        listing(sara, first);

        send(HttpMethod.PUT, "/api/artists/me", token, """
                {"stageName": "DJ Sara", "genre": "Techno", "imageUrl": "%s", "bookingPrice": 10,
                 "status": "AVAILABLE"}""".formatted(second)).andExpect(status().isOk());
        get(first, null).andExpect(status().isNotFound());
        get(second, null).andExpect(status().isOk());

        send(HttpMethod.DELETE, "/api/artists/me", token, null).andExpect(status().is2xxSuccessful());
        get(second, null).andExpect(status().isNotFound());
    }

    @Test
    void theActivityListNamesNoCustomer() throws Exception {
        post("/api/auth/register/customer", null, """
                {"name": "Sara Alami", "email": "sara@test.local", "password": "%s", "privacyAcknowledged": true}"""
                .formatted(PASSWORD)).andExpect(status().isCreated());
        User sara = mongo.findAll(User.class).get(0);
        String token = tokenFor(sara);
        String admin = tokenFor(createUser(Role.ADMIN));
        send(HttpMethod.PUT, "/api/me/profile", token, "{\"name\": \"Sara Alami\"}").andExpect(status().isOk());
        post("/api/me/deletion-request", token, null).andExpect(status().isOk());
        send(HttpMethod.DELETE, "/api/me/deletion-request", token, null).andExpect(status().isOk());
        post("/api/artist-applications", token, """
                {"stageName": "DJ Sara", "genre": "Techno", "description": "Twenty characters or more",
                 "bookingPrice": 10, "acceptedRules": true}""").andExpect(status().isCreated());
        String application = mongo.findAll(ArtistApplication.class).get(0).getId();
        post("/api/artist-applications/" + application + "/decline", admin, "{}").andExpect(status().isOk());
        send(HttpMethod.PUT, "/api/users/" + sara.getId(), admin, "{\"active\": true}").andExpect(status().isOk());
        send(HttpMethod.DELETE, "/api/users/" + sara.getId(), admin, null).andExpect(status().isNoContent());

        assertThat(mongo.findAll(Activity.class)).hasSize(8).extracting(Activity::getTitle)
                .allSatisfy(title -> assertThat(title).doesNotContain("Sara", "Deleted user"));
    }

    @ParameterizedTest
    @CsvSource({"activities, 365", "tickets, 1826", "artist_booking_requests, 1826"})
    void oldRecordsAreErasedByTheDatabase(String collection, long days) {
        assertThat(mongo.getCollection(collection).listIndexes())
                .filteredOn(index -> index.containsKey("expireAfterSeconds"))
                .singleElement().satisfies(index -> {
                    assertThat(index.get("key", org.bson.Document.class)).containsOnlyKeys("createdAt");
                    assertThat(((Number) index.get("expireAfterSeconds")).longValue())
                            .isEqualTo(Duration.ofDays(days).toSeconds());
                });
    }
}
