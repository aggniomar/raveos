package com.raveos.upload.service;

import com.raveos.artist.entity.Artist;
import com.raveos.artistapplication.entity.ArtistApplication;
import com.raveos.common.ApiException;
import com.raveos.common.RateLimiter;
import com.raveos.equipment.entity.Equipment;
import com.raveos.event.entity.Event;
import com.raveos.upload.dto.UploadResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.regex.Pattern;

import static org.springframework.data.mongodb.core.query.Criteria.where;
import static org.springframework.data.mongodb.core.query.Query.query;

@Service
public class UploadService {

    private static final long MAX_BYTES = 5L * 1024 * 1024;
    private static final int UPLOADS_PER_HOUR = 40;

    private final Path root;
    private final ImageStorage storage;
    private final RateLimiter rateLimiter;
    private final MongoTemplate mongo;

    public UploadService(
            @Value("${raveos.uploads.dir:uploads}") String dir,
            ImageStorage storage,
            RateLimiter rateLimiter,
            MongoTemplate mongo
    ) {
        this.root = Path.of(dir).toAbsolutePath().normalize();
        this.storage = storage;
        this.rateLimiter = rateLimiter;
        this.mongo = mongo;
    }

    public UploadResponse store(MultipartFile file, String userId) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Choose an image to upload");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Image must be 5 MB or smaller");
        }
        rateLimiter.check("upload", userId, UPLOADS_PER_HOUR, Duration.ofHours(1));
        byte[] picture;
        try {
            picture = file.getBytes();
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Could not read the image");
        }
        ImageType type = ImageType.of(picture).orElseThrow(() -> new ApiException(
                HttpStatus.BAD_REQUEST, "Only JPEG, PNG, WebP or GIF images are allowed"));
        return new UploadResponse(storage.save(picture, type));
    }

    /** Deletes a picture that nothing shows any more. The records of the leaving user do not count. */
    public void deleteUnused(String url, String leavingUserId) {
        if (url != null && !url.isBlank() && !isUsed(url, leavingUserId)) {
            storage.delete(url);
        }
    }

    /** An artist can type any address, so it may be the picture of an event or of someone else. */
    private boolean isUsed(String url, String leavingUserId) {
        // The same picture can have several addresses. The name of the file stays the same.
        String name = url.substring(url.lastIndexOf('/') + 1).replaceFirst("\\.\\w+$", "");
        Pattern picture = Pattern.compile(Pattern.quote(name));
        Criteria byOthers = where("imageUrl").regex(picture);
        if (leavingUserId != null) {
            byOthers = byOthers.and("userId").ne(leavingUserId);
        }
        return mongo.exists(query(byOthers), Artist.class)
                || mongo.exists(query(byOthers), ArtistApplication.class)
                || mongo.exists(query(where("imageUrl").regex(picture)), Equipment.class)
                || mongo.exists(query(where("imageUrls").regex(picture)), Event.class);
    }

    public Resource load(String filename) {
        Path path = resolveSafe(filename);
        if (!Files.exists(path) || !Files.isRegularFile(path)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Image not found");
        }
        try {
            return new UrlResource(path.toUri());
        } catch (MalformedURLException ex) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Image not found");
        }
    }

    public MediaType mediaType(String filename) {
        String lower = filename == null ? "" : filename.toLowerCase();
        if (lower.endsWith(".png")) {
            return MediaType.IMAGE_PNG;
        }
        if (lower.endsWith(".gif")) {
            return MediaType.IMAGE_GIF;
        }
        if (lower.endsWith(".webp")) {
            return MediaType.parseMediaType("image/webp");
        }
        return MediaType.IMAGE_JPEG;
    }

    private Path resolveSafe(String filename) {
        if (filename == null || filename.isBlank()
                || filename.contains("..")
                || filename.contains("/")
                || filename.contains("\\")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid file name");
        }
        Path path = root.resolve(filename).normalize();
        if (!path.startsWith(root)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid file name");
        }
        return path;
    }
}
