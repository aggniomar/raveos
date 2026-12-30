package com.raveos.upload.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
@ConditionalOnProperty(name = "raveos.uploads.storage", havingValue = "disk", matchIfMissing = true)
public class DiskImageStorage implements ImageStorage {

    private static final Pattern OURS = Pattern.compile("/api/uploads/([0-9a-f-]{36}\\.[a-z]+)");

    private final Path root;

    public DiskImageStorage(@Value("${raveos.uploads.dir:uploads}") String dir) {
        this.root = Path.of(dir).toAbsolutePath().normalize();
    }

    @Override
    public String save(byte[] picture, ImageType type) {
        String filename = UUID.randomUUID() + type.extension();
        try {
            Files.createDirectories(root);
            Files.write(root.resolve(filename), picture);
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
        return "/api/uploads/" + filename;
    }

    @Override
    public void delete(String url) {
        Matcher address = OURS.matcher(url);
        if (!address.matches()) {
            return;
        }
        try {
            Files.deleteIfExists(root.resolve(address.group(1)));
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }
}
