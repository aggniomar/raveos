package com.raveos.upload.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

@Component
@ConditionalOnProperty(name = "raveos.uploads.storage", havingValue = "disk", matchIfMissing = true)
public class DiskImageStorage implements ImageStorage {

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
}
