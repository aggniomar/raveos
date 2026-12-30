package com.raveos;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.raveos.security.JwtService;
import com.raveos.user.entity.Role;
import com.raveos.user.entity.User;
import com.raveos.user.repository.UserRepository;
import org.bson.Document;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.wait.strategy.Wait;

import java.time.Instant;

/** Runs the whole application on a real, empty MongoDB in Docker. */
@SpringBootTest
public abstract class IntegrationTest {

    protected static final String PASSWORD = "test-password-1";

    // Shared by every test class. Testcontainers removes it when the tests end.
    private static final GenericContainer<?> MONGO = new GenericContainer<>("mongo:8.0")
            .withExposedPorts(27017)
            .waitingFor(Wait.forLogMessage("(?i).*waiting for connections.*", 1));

    static {
        MONGO.start();
    }

    @Autowired
    private WebApplicationContext context;
    @Autowired
    protected MongoTemplate mongo;
    @Autowired
    private UserRepository users;
    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private JwtService jwtService;

    private final ObjectMapper json = new ObjectMapper();
    private MockMvc mvc;

    @DynamicPropertySource
    static void settings(DynamicPropertyRegistry registry) {
        registry.add("spring.data.mongodb.uri",
                () -> "mongodb://" + MONGO.getHost() + ":" + MONGO.getMappedPort(27017));
        registry.add("spring.data.mongodb.database", () -> "raveos_test");
        registry.add("jwt.secret", () -> "only-for-tests-only-for-tests-only-for-tests");
        registry.add("raveos.admin.email", () -> "first-admin@test.local");
        registry.add("raveos.admin.password", () -> PASSWORD);
    }

    @BeforeEach
    void startEmpty() {
        // Remove the data but keep the indexes.
        mongo.getCollectionNames().forEach(name -> mongo.getCollection(name).deleteMany(new Document()));
        mvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(SecurityMockMvcConfigurers.springSecurity())
                .build();
    }

    protected User createUser(Role role) {
        return createUser(role, role.name().toLowerCase() + "@test.local");
    }

    protected User createUser(Role role, String email) {
        return users.save(User.builder()
                .name("Test " + role)
                .email(email)
                .password(passwordEncoder.encode(PASSWORD))
                .role(role)
                .active(true)
                .createdAt(Instant.now())
                .build());
    }

    protected String tokenFor(User user) {
        return jwtService.generateToken(user.getEmail(), user.getRole());
    }

    /** Sends a request. A null token means a visitor who is not signed in. */
    protected ResultActions send(HttpMethod method, String path, String token, String body) throws Exception {
        MockHttpServletRequestBuilder request = MockMvcRequestBuilders.request(method, path);
        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(body);
        }
        return mvc.perform(request);
    }

    protected ResultActions get(String path, String token) throws Exception {
        return send(HttpMethod.GET, path, token, null);
    }

    protected ResultActions post(String path, String token, String body) throws Exception {
        return send(HttpMethod.POST, path, token, body);
    }

    protected JsonNode read(ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsString());
    }
}
