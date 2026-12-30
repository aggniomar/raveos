package com.raveos.upload.service;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import java.util.Optional;
import java.util.Set;

/** The pictures we accept, recognised from the content of the file and not from its name. */
public enum ImageType {
    JPEG(".jpg"),
    PNG(".png"),
    GIF(".gif"),
    WEBP(".webp");

    private static final int MAX_SIDE = 10_000;
    private static final Set<String> WEBP_PARTS = Set.of("VP8 ", "VP8L", "VP8X");

    private final String extension;

    ImageType(String extension) {
        this.extension = extension;
    }

    public String extension() {
        return extension;
    }

    public static Optional<ImageType> of(byte[] file) {
        return isWebp(file) ? Optional.of(WEBP) : readByJava(file);
    }

    /** Java cannot open WebP, so its header and announced length are checked. */
    private static boolean isWebp(byte[] file) {
        return file.length >= 20
                && text(file, 0).equals("RIFF")
                && text(file, 8).equals("WEBP")
                && WEBP_PARTS.contains(text(file, 12))
                && ByteBuffer.wrap(file).order(ByteOrder.LITTLE_ENDIAN).getInt(4) == file.length - 8;
    }

    private static String text(byte[] file, int start) {
        return new String(file, start, 4, StandardCharsets.ISO_8859_1);
    }

    private static Optional<ImageType> readByJava(byte[] file) {
        try (ImageInputStream input = ImageIO.createImageInputStream(new ByteArrayInputStream(file))) {
            Iterator<ImageReader> readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                return Optional.empty();
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(input);
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                if (width < 1 || height < 1 || width > MAX_SIDE || height > MAX_SIDE) {
                    return Optional.empty();
                }
                return switch (reader.getFormatName().toLowerCase()) {
                    case "jpeg" -> Optional.of(JPEG);
                    case "png" -> Optional.of(PNG);
                    case "gif" -> Optional.of(GIF);
                    default -> Optional.empty();
                };
            } finally {
                reader.dispose();
            }
        } catch (IOException | RuntimeException ex) {
            return Optional.empty();
        }
    }
}
