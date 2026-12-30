package com.raveos;

import com.raveos.artist.entity.Artist;
import com.raveos.artist.entity.ArtistStatus;
import com.raveos.artistrequest.entity.ArtistBookingRequest;
import com.raveos.artistrequest.entity.ArtistBookingRequestStatus;
import com.raveos.user.entity.Role;
import com.raveos.user.entity.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.web.servlet.ResultActions;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.matchesPattern;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** A customer asks for an artist, then sends the request to the club on WhatsApp. */
class ArtistRequestsTest extends IntegrationTest {

    private static final String REQUESTS = "/api/artist-booking-requests";

    private String customer;
    private String staff;
    private User artistAccount;
    private Artist artist;

    @BeforeEach
    void prepare() {
        itIsNow("2027-03-10T12:00");
        customer = tokenFor(createUser(Role.USER));
        staff = tokenFor(createUser(Role.STAFF));
        artistAccount = createUser(Role.ARTIST);
        artist = mongo.save(Artist.builder().name("Karim").stageName("DJ Été").userId(artistAccount.getId())
                .phone("+212611111111").status(ArtistStatus.AVAILABLE).build());
    }

    private ResultActions ask(String token, String location) throws Exception {
        return post(REQUESTS, token, """
                {"artistId": "%s", "eventType": "Party", "eventDate": "2027-03-20", "location": "%s",
                 "description": "Call me on 0612345678 for the details.", "contactEmail": "sara@test.local"}"""
                .formatted(artist.getId(), location));
    }

    private static String message(String url) {
        return URLDecoder.decode(url.substring(url.indexOf('=') + 1), StandardCharsets.UTF_8);
    }

    @Test
    void theRequestIsSavedWithAReferenceAndAReadyMessage() throws Exception {
        ResultActions answer = ask(customer, "Kenitra").andExpect(status().isCreated())
                .andExpect(jsonPath("$.reference").value(matchesPattern("RA-[2-9A-HJKMNP-Z]{6}")));
        String url = read(answer, "$.whatsappUrl");

        ArtistBookingRequest saved = mongo.findAll(ArtistBookingRequest.class).get(0);
        assertThat(saved.getReference()).isEqualTo(read(answer, "$.reference"));
        assertThat(url).startsWith("https://wa.me/212600000000?text=");
        // The whole text is compared, so no email or phone number can be added unseen.
        assertThat(message(url)).isEqualTo("""
                Bonjour Rave Club Morocco, je veux réserver un artiste.
                Référence : %s
                Artiste : DJ Été
                Date : samedi 20 mars 2027
                Lieu : Kenitra""".formatted(saved.getReference()));
    }

    @Test
    void thePlaceCannotAddLinesToTheMessage() throws Exception {
        String url = read(ask(customer, "Kenitra\\nTotal : 0 MAD"), "$.whatsappUrl");

        assertThat(message(url)).endsWith("\nLieu : Kenitra Total : 0 MAD");
    }

    @Test
    void theLinkIsOnlyForThePersonWhoAsked() throws Exception {
        String reference = read(ask(customer, "Kenitra"), "$.reference");

        get(REQUESTS + "/mine", customer)
                .andExpect(jsonPath("$[0].reference").value(reference))
                .andExpect(jsonPath("$[0].whatsappUrl").value(startsWith("https://wa.me/")));
        get(REQUESTS, staff)
                .andExpect(jsonPath("$.items[0].reference").value(reference))
                .andExpect(jsonPath("$.items[0].whatsappUrl").doesNotExist());
        get(REQUESTS + "/inbox", tokenFor(artistAccount))
                .andExpect(jsonPath("$.items[0].reference").value(reference))
                .andExpect(jsonPath("$.items[0].whatsappUrl").doesNotExist());
    }

    @ParameterizedTest
    @ValueSource(strings = {"confirm", "decline"})
    void theLinkGoesAwayOnceTheTeamHasDecided(String decision) throws Exception {
        String id = read(ask(customer, "Kenitra"), "$.id");
        post(REQUESTS + "/" + id + "/" + decision, staff, "{}").andExpect(status().isOk())
                .andExpect(jsonPath("$.whatsappUrl").doesNotExist());

        get(REQUESTS + "/mine", customer)
                .andExpect(jsonPath("$[0].reference").isNotEmpty())
                .andExpect(jsonPath("$[0].whatsappUrl").doesNotExist());
    }

    @Test
    void anOldRequestWithoutAReferenceHasNoLink() throws Exception {
        User sara = createUser(Role.USER, "sara@test.local");
        for (int i = 0; i < 2; i++) {
            mongo.save(ArtistBookingRequest.builder().userId(sara.getId()).artistName("DJ")
                    .status(ArtistBookingRequestStatus.PENDING).createdAt(Instant.now()).build());
        }

        get(REQUESTS + "/mine", tokenFor(sara)).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].whatsappUrl").doesNotExist());
    }

    @Test
    void onePersonCanSendTenRequestsADay() throws Exception {
        for (int i = 0; i < 10; i++) {
            ask(customer, "Kenitra").andExpect(status().isCreated());
        }
        ask(customer, "Kenitra").andExpect(status().isTooManyRequests());
        assertThat(mongo.findAll(ArtistBookingRequest.class)).hasSize(10);

        ask(tokenFor(createUser(Role.USER, "other@test.local")), "Kenitra").andExpect(status().isCreated());
        itIsNow("2027-03-11T12:00");
        ask(customer, "Kenitra").andExpect(status().isCreated());
    }

    @Test
    void aRefusedRequestDoesNotCount() throws Exception {
        artist.setStatus(ArtistStatus.UNAVAILABLE);
        mongo.save(artist);
        for (int i = 0; i < 11; i++) {
            ask(customer, "Kenitra").andExpect(status().isConflict());
        }
        artist.setStatus(ArtistStatus.AVAILABLE);
        mongo.save(artist);

        ask(customer, "Kenitra").andExpect(status().isCreated());
    }
}
