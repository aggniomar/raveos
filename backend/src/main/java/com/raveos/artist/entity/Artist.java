package com.raveos.artist.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "artists")
public class Artist {

    @Id
    private String id;

    /** Linked account when this catalog entry came from an approved artist application. */
    @Indexed
    private String userId;

    private String name;
    private String stageName;
    private String genre;
    private String email;
    private String phone;
    private String description;
    private String imageUrl;
    private BigDecimal bookingPrice;
    private ArtistStatus status;
    private Instant createdAt;
}
