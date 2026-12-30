package com.raveos;

import com.raveos.user.entity.Role;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** What someone who is not signed in can read. */
class PublicPagesTest extends IntegrationTest {

    @Test
    void aVisitorSeesOnlyThePublicPartOfAnEvent() throws Exception {
        String id = read(post("/api/events", tokenFor(createUser(Role.MANAGER)), """
                {"name": "Night", "location": "Kenitra", "date": "%s", "startTime": "22:00", "endTime": "05:00",
                 "status": "CONFIRMED", "capacity": 200, "expectedAttendance": 150, "standardPrice": 150}"""
                .formatted(LocalDate.now().plusMonths(1))).andExpect(status().isCreated()), "$.id");

        Map<String, Object> event = read(get("/api/events/public/" + id, null).andExpect(status().isOk()), "$");

        assertThat(event).containsOnlyKeys("id", "name", "description", "location", "date", "startTime", "endTime",
                "status", "theme", "artistName", "rules", "imageUrls", "earlyBirdPrice", "standardPrice", "vipPrice",
                "soldOut");
        assertThat(event).containsEntry("soldOut", false);
        get("/api/events/public", null).andExpect(status().isOk()).andExpect(jsonPath("$[0].name").value("Night"));
    }

    @Test
    void aVisitorSeesTheStageNameAndNotTheRealName() throws Exception {
        post("/api/artists", tokenFor(createUser(Role.MANAGER)), """
                {"name": "Real Name", "stageName": "DJ Test", "genre": "Techno", "status": "AVAILABLE",
                 "email": "artist@test.local", "phone": "0600000000", "bookingPrice": 1000}""")
                .andExpect(status().isCreated());

        String body = get("/api/artists/available", null).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].stageName").value("DJ Test"))
                .andReturn().getResponse().getContentAsString();

        assertThat(body).doesNotContain("Real Name", "artist@test.local", "0600000000");
    }
}
