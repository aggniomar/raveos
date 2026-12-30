package com.raveos;

import com.jayway.jsonpath.JsonPath;
import com.mongodb.event.CommandListener;
import com.mongodb.event.CommandStartedEvent;
import com.raveos.security.JwtService;
import com.raveos.user.entity.Role;
import com.raveos.user.entity.User;
import com.raveos.user.repository.UserRepository;
import org.bson.Document;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.mongodb.autoconfigure.MongoClientSettingsBuilderCustomizer;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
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
import org.springframework.test.web.servlet.result.MockMvcResultMatchers;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.wait.strategy.Wait;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.IntStream;

/** Runs the whole application on a real, empty MongoDB in Docker. */
@SpringBootTest
@Import({IntegrationTest.TestClock.class, IntegrationTest.QueryCounter.class})
public abstract class IntegrationTest {

    protected static final String PASSWORD = "test-password-1";
    protected static final String SECRET = "only-for-tests-only-for-tests-only-for-tests";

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

    protected MockMvc mvc;
    // Hashing is slow on purpose, so the tests do it once.
    private static String passwordHash;

    @DynamicPropertySource
    static void settings(DynamicPropertyRegistry registry) {
        registry.add("spring.mongodb.uri",
                () -> "mongodb://" + MONGO.getHost() + ":" + MONGO.getMappedPort(27017));
        registry.add("spring.mongodb.database", () -> "raveos_test");
        registry.add("raveos.uploads.dir", () -> "target/test-uploads");
        registry.add("jwt.secret", () -> SECRET);
        registry.add("raveos.admin.email", () -> "first-admin@test.local");
        registry.add("raveos.admin.password", () -> PASSWORD);
        registry.add("raveos.whatsapp.number", () -> "+212 600-000-000");
    }

    /** The application's clock. Tests can move it. */
    @TestConfiguration
    static class TestClock {

        static volatile Instant fixed;

        @Bean
        @Primary
        Clock testClock() {
            return new Clock() {
                @Override
                public ZoneId getZone() {
                    return ZoneOffset.UTC;
                }

                @Override
                public Clock withZone(ZoneId zone) {
                    return Clock.fixed(instant(), zone);
                }

                @Override
                public Instant instant() {
                    return fixed == null ? Instant.now() : fixed;
                }
            };
        }
    }

    /** Counts the reads sent to the database. */
    @TestConfiguration
    static class QueryCounter {

        static final AtomicInteger reads = new AtomicInteger();

        @Bean
        MongoClientSettingsBuilderCustomizer countReads() {
            return settings -> settings.addCommandListener(new CommandListener() {
                @Override
                public void commandStarted(CommandStartedEvent event) {
                    if (Set.of("find", "aggregate", "count").contains(event.getCommandName())) {
                        reads.incrementAndGet();
                    }
                }
            });
        }
    }

    /** How many times a page reads the database. */
    protected int readsFor(String path, String token) throws Exception {
        QueryCounter.reads.set(0);
        get(path, token).andExpect(MockMvcResultMatchers.status().isOk());
        return QueryCounter.reads.get();
    }

    /** Morocco is on GMT all year since 20 September 2026. */
    protected void itIsNow(String moroccoTime) {
        TestClock.fixed = LocalDateTime.parse(moroccoTime).toInstant(ZoneOffset.UTC);
    }

    @BeforeEach
    void startEmpty() {
        TestClock.fixed = null;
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
                .password(passwordHash())
                .role(role)
                .active(true)
                .createdAt(Instant.now())
                .build());
    }

    private String passwordHash() {
        if (passwordHash == null) {
            passwordHash = passwordEncoder.encode(PASSWORD);
        }
        return passwordHash;
    }

    protected String tokenFor(User user) {
        return jwtService.generateToken(user);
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

    /** Reads one value of the answer, for example "$.id". */
    protected <T> T read(ResultActions result, String jsonPath) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), jsonPath);
    }

    private static final AtomicInteger visitors = new AtomicInteger();

    /** Reserves as a new visitor each time: another phone and another address, so no limit is reached. */
    protected ResultActions reserve(String eventId, String type, int quantity, String token) throws Exception {
        int visitor = visitors.incrementAndGet();
        return reserve("10.1.%d.%d".formatted(visitor / 250, visitor % 250), token, """
                {"eventId": "%s", "ticketType": "%s", "quantity": %d, "name": "Sara Alami", "phone": "06%08d",
                 "privacyAccepted": true, "requestKey": "%s"}"""
                .formatted(eventId, type, quantity, visitor, UUID.randomUUID()));
    }

    protected ResultActions reserve(String address, String token, String body) throws Exception {
        MockHttpServletRequestBuilder request = MockMvcRequestBuilders.post("/api/reservations")
                .contentType(MediaType.APPLICATION_JSON).content(body)
                .with(http -> {
                    http.setRemoteAddr(address);
                    return http;
                });
        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }
        return mvc.perform(request);
    }

    /** Starts everything at the same moment and gives the answers. */
    protected static List<Integer> together(List<Callable<Integer>> actions) throws Exception {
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

    protected static List<Callable<Integer>> times(int count, Callable<Integer> action) {
        return IntStream.range(0, count).mapToObj(i -> action).toList();
    }
}
