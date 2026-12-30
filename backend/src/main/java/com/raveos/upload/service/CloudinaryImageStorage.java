package com.raveos.upload.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import com.raveos.common.ApiException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Free hosts erase their disk, so online the pictures are kept by Cloudinary. */
@Component
@ConditionalOnProperty(name = "raveos.uploads.storage", havingValue = "cloudinary")
public class CloudinaryImageStorage implements ImageStorage {

    private static final String FOLDER = "raveos";

    private final RestClient client;
    private final Pattern ours;
    private final String cloudName;
    private final String apiKey;
    private final String apiSecret;

    @Autowired
    public CloudinaryImageStorage(
            @Value("${raveos.uploads.cloudinary.cloud-name}") String cloudName,
            @Value("${raveos.uploads.cloudinary.api-key}") String apiKey,
            @Value("${raveos.uploads.cloudinary.api-secret}") String apiSecret
    ) {
        this("https://api.cloudinary.com/v1_1", cloudName, apiKey, apiSecret);
    }

    public CloudinaryImageStorage(String address, String cloudName, String apiKey, String apiSecret) {
        if (cloudName.isBlank() || apiKey.isBlank() || apiSecret.isBlank()) {
            throw new IllegalStateException("Cloudinary is chosen but its settings are empty");
        }
        SimpleClientHttpRequestFactory requests = new SimpleClientHttpRequestFactory();
        requests.setConnectTimeout(Duration.ofSeconds(10));
        requests.setReadTimeout(Duration.ofSeconds(30));
        this.client = RestClient.builder().baseUrl(address).requestFactory(requests).build();
        this.ours = Pattern.compile("https://res\\.cloudinary\\.com/" + Pattern.quote(cloudName)
                + "/image/upload/(?:v\\d+/)?(" + FOLDER + "/[\\w-]+)\\.\\w+");
        this.cloudName = cloudName;
        this.apiKey = apiKey;
        this.apiSecret = apiSecret;
    }

    @Override
    public String save(byte[] picture, ImageType type) {
        String timestamp = String.valueOf(Instant.now().getEpochSecond());
        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        form.add("file", new ByteArrayResource(picture) {
            @Override
            public String getFilename() {
                return "picture" + type.extension();
            }
        });
        form.add("folder", FOLDER);
        form.add("timestamp", timestamp);
        form.add("api_key", apiKey);
        form.add("signature", sign("folder=" + FOLDER + "&timestamp=" + timestamp));
        try {
            Map<?, ?> answer = client.post()
                    .uri("/{cloud}/image/upload", cloudName)
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(form)
                    .retrieve()
                    .body(Map.class);
            if (answer != null && answer.get("secure_url") instanceof String url) {
                return url;
            }
        } catch (RestClientException ex) {
            // Same answer as an empty reply.
        }
        throw new ApiException(HttpStatus.BAD_GATEWAY, "Could not save the image. Please try again.");
    }

    @Override
    public void delete(String url) {
        Matcher address = ours.matcher(url);
        if (!address.matches()) {
            return;
        }
        String picture = address.group(1);
        String timestamp = String.valueOf(Instant.now().getEpochSecond());
        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        form.add("public_id", picture);
        // Also removes the copies kept by Cloudinary's delivery network.
        form.add("invalidate", "true");
        form.add("timestamp", timestamp);
        form.add("api_key", apiKey);
        form.add("signature", sign("invalidate=true&public_id=" + picture + "&timestamp=" + timestamp));
        try {
            Map<?, ?> answer = client.post()
                    .uri("/{cloud}/image/destroy", cloudName)
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(form)
                    .retrieve()
                    .body(Map.class);
            if (answer != null && ("ok".equals(answer.get("result")) || "not found".equals(answer.get("result")))) {
                return;
            }
        } catch (RestClientException ex) {
            // Same answer as a refusal.
        }
        throw new ApiException(HttpStatus.BAD_GATEWAY, "Could not delete the image. Please try again.");
    }

    /** Cloudinary's rule: SHA-1 of the settings in alphabetical order, followed by the secret. */
    private String sign(String settings) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-1")
                    .digest((settings + apiSecret).getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
