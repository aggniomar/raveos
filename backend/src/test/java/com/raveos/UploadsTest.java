package com.raveos;

import com.raveos.common.ApiException;
import com.raveos.upload.service.CloudinaryImageStorage;
import com.raveos.upload.service.DiskImageStorage;
import com.raveos.upload.service.ImageType;
import com.raveos.user.entity.Role;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Base64;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class UploadsTest extends IntegrationTest {

    /** The smallest valid WebP picture. */
    private static final byte[] WEBP = Base64.getDecoder()
            .decode("UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA");

    private static byte[] picture(String format) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(4, 4, BufferedImage.TYPE_INT_RGB), format, out);
        return out.toByteArray();
    }

    private ResultActions upload(String token, String contentType, byte[] bytes) throws Exception {
        var request = multipart("/api/uploads").file(new MockMultipartFile("file", "photo", contentType, bytes));
        if (token != null) {
            request.header(HttpHeaders.AUTHORIZATION, "Bearer " + token);
        }
        return mvc.perform(request);
    }

    @ParameterizedTest
    @EnumSource(value = Role.class, names = {"ADMIN", "MANAGER", "ARTIST"})
    void theseRolesCanUpload(Role role) throws Exception {
        String url = read(upload(tokenFor(createUser(role)), "image/png", picture("png"))
                .andExpect(status().isCreated()), "$.url");

        get(url, null)
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/png"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"));
    }

    @Test
    void othersCannotUpload() throws Exception {
        upload(null, "image/png", picture("png")).andExpect(status().isUnauthorized());
        upload(tokenFor(createUser(Role.USER)), "image/png", picture("png")).andExpect(status().isForbidden());
        upload(tokenFor(createUser(Role.STAFF)), "image/png", picture("png")).andExpect(status().isForbidden());
    }

    @Test
    void theTypeComesFromTheFileAndNotFromTheBrowser() throws Exception {
        String token = tokenFor(createUser(Role.MANAGER));

        String gif = read(upload(token, "image/png", picture("gif")).andExpect(status().isCreated()), "$.url");
        assertThat(gif).endsWith(".gif");
        String jpg = read(upload(token, "text/html", picture("jpg")).andExpect(status().isCreated()), "$.url");
        assertThat(jpg).endsWith(".jpg");
        String webp = read(upload(token, "image/webp", WEBP).andExpect(status().isCreated()), "$.url");
        assertThat(webp).endsWith(".webp");
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "<html><script>alert(1)</script></html>",
            "GIF89a<script>alert(1)</script>",
            "RIFFxxxxWEBP<script>alert(1)</script>",
            "\u00ff\u00d8\u00ff<script>alert(1)</script>"})
    void aFileThatOnlyPretendsToBeAPictureIsRefused(String fake) throws Exception {
        upload(tokenFor(createUser(Role.MANAGER)), "image/png", fake.getBytes(StandardCharsets.ISO_8859_1))
                .andExpect(status().isBadRequest());
    }

    @Test
    void onePersonCannotUploadWithoutEnd() throws Exception {
        String token = tokenFor(createUser(Role.ARTIST));
        itIsNow("2027-03-12T12:00");
        for (int i = 0; i < 40; i++) {
            upload(token, "image/png", picture("png")).andExpect(status().isCreated());
        }

        upload(token, "image/png", picture("png")).andExpect(status().isTooManyRequests());
        itIsNow("2027-03-12T13:00");
        upload(token, "image/png", picture("png")).andExpect(status().isCreated());
    }

    /** The real service is replaced by a small local one that keeps what it receives. */
    @Test
    void theOnlineStorageSendsASignedPicture() throws Exception {
        List<String> received = new CopyOnWriteArrayList<>();
        HttpServer cloud = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        cloud.createContext("/", exchange -> {
            received.add(exchange.getRequestURI() + "\n"
                    + new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.ISO_8859_1));
            byte[] answer = """
                    {"secure_url": "https://res.example/demo/image/upload/v1/raveos/abc.png"}"""
                    .getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, answer.length);
            exchange.getResponseBody().write(answer);
            exchange.close();
        });
        cloud.start();
        try {
            var storage = new CloudinaryImageStorage(
                    "http://127.0.0.1:" + cloud.getAddress().getPort(), "demo", "key-1", "secret-1");

            String url = storage.save(picture("png"), ImageType.PNG);

            assertThat(url).isEqualTo("https://res.example/demo/image/upload/v1/raveos/abc.png");
            assertThat(received).hasSize(1).allSatisfy(request ->
                    assertThat(request).contains("signature", "key-1").doesNotContain("secret-1"));
            assertThat(received.get(0)).startsWith("/demo/image/upload").contains("PNG");
        } finally {
            cloud.stop(0);
        }
    }

    @Test
    void theOnlineStorageDeletesOnlyItsOwnPictures() throws Exception {
        List<String> received = new CopyOnWriteArrayList<>();
        List<String> answers = new CopyOnWriteArrayList<>(List.of("ok", "not found", "error"));
        HttpServer cloud = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        cloud.createContext("/", exchange -> {
            received.add(exchange.getRequestURI() + "\n"
                    + new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.ISO_8859_1));
            byte[] answer = "{\"result\": \"%s\"}".formatted(answers.remove(0)).getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, answer.length);
            exchange.getResponseBody().write(answer);
            exchange.close();
        });
        cloud.start();
        try {
            var storage = new CloudinaryImageStorage(
                    "http://127.0.0.1:" + cloud.getAddress().getPort(), "demo", "key-1", "secret-1");
            String ours = "https://res.cloudinary.com/demo/image/upload/v1/raveos/abc.png";

            storage.delete("https://res.cloudinary.com/other/image/upload/v1/raveos/abc.png");
            storage.delete("https://res.cloudinary.com/demo/image/upload/v1/elsewhere/abc.png");
            storage.delete("https://example.com/?x=" + ours);
            storage.delete("/api/uploads/abc.png");
            assertThat(received).isEmpty();

            storage.delete(ours);
            storage.delete(ours);
            assertThat(received).hasSize(2).allSatisfy(request -> assertThat(request)
                    .startsWith("/demo/image/destroy").contains("raveos/abc", "signature").doesNotContain("secret-1"));
            assertThatThrownBy(() -> storage.delete(ours)).isInstanceOf(ApiException.class);
        } finally {
            cloud.stop(0);
        }
    }

    @Test
    void theDiskStorageDeletesOnlyItsOwnPictures(@TempDir Path folder) throws Exception {
        Path outside = Files.writeString(folder.resolve("keep.png"), "x");
        var storage = new DiskImageStorage(folder.resolve("pictures").toString());
        String url = storage.save(picture("png"), ImageType.PNG);
        Path saved = folder.resolve("pictures").resolve(url.substring(url.lastIndexOf('/') + 1));
        assertThat(saved).exists();

        storage.delete("/api/uploads/../keep.png");
        storage.delete("https://example.com" + url);
        assertThat(outside).exists();
        assertThat(saved).exists();

        storage.delete(url);
        storage.delete(url);
        assertThat(saved).doesNotExist();
    }
}
