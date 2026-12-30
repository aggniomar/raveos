package com.raveos;

import com.raveos.artist.entity.Artist;
import com.raveos.equipment.entity.Equipment;
import com.raveos.event.entity.Event;
import com.raveos.user.entity.Role;
import com.raveos.user.entity.User;
import org.bson.Document;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.http.HttpStatus;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ApplicationStartTest extends IntegrationTest {

    @Autowired
    private List<CommandLineRunner> startupWriters;

    private void start() throws Exception {
        for (CommandLineRunner writer : startupWriters) {
            writer.run();
        }
    }

    private Map<String, List<Document>> everything() {
        Map<String, List<Document>> data = new TreeMap<>();
        mongo.getCollectionNames().forEach(name -> data.put(name, mongo.getCollection(name).find().into(new ArrayList<>())));
        return data;
    }

    @Test
    void firstStartCreatesOnlyTheAdministrator() throws Exception {
        start();
        start();

        assertThat(everything().entrySet().stream().filter(entry -> !entry.getValue().isEmpty()).map(Map.Entry::getKey))
                .containsExactly("users");

        assertThat(mongo.findAll(User.class))
                .singleElement()
                .satisfies(user -> {
                    assertThat(user.getEmail()).isEqualTo("first-admin@test.local");
                    assertThat(user.getRole()).isEqualTo(Role.ADMIN);
                    assertThat(user.getPassword()).isNotEqualTo(PASSWORD);
                });
    }

    @Test
    void firstAdministratorCanSignIn() throws Exception {
        start();

        post("/api/auth/login", null, """
                {"email": "first-admin@test.local", "password": "%s"}""".formatted(PASSWORD))
                .andExpect(status().is(HttpStatus.OK.value()))
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.role").value("ADMIN"))
                .andExpect(jsonPath("$.user.password").doesNotExist());
    }

    @Test
    void aRestartNeverChangesTheClubsRecords() throws Exception {
        start();
        // Real records with nothing in the optional fields.
        mongo.save(Artist.builder().name("Noor").stageName("DJ Noor").build());
        mongo.save(Equipment.builder().name("Fog Machine").quantity(2).availableQuantity(2).build());
        mongo.save(Event.builder().name("Techno Underground").location("Kenitra").date(LocalDate.now().plusDays(5)).build());
        Map<String, List<Document>> before = everything();

        start();

        assertThat(everything()).isEqualTo(before);
    }

    @Test
    void theFirstAdministratorDoesNotComeBackAfterAnEmailChange() throws Exception {
        createUser(Role.ADMIN, "omar@test.local");

        start();

        assertThat(mongo.findAll(User.class)).extracting(User::getEmail).containsExactly("omar@test.local");
    }

    @Test
    void anAddressAlreadyUsedByAnotherRoleDoesNotStopTheStart() throws Exception {
        createUser(Role.USER, "first-admin@test.local");

        start();

        assertThat(mongo.findAll(User.class)).singleElement()
                .satisfies(user -> assertThat(user.getRole()).isEqualTo(Role.USER));
    }
}
