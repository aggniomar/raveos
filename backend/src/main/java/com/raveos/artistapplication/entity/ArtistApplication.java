package com.raveos.artistapplication.entity;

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
@Document(collection = "artist_applications")
public class ArtistApplication {

    @Id
    private String id;

    @Indexed
    private String userId;
    private String userName;
    private String userEmail;

    private String stageName;
    private String genre;
    private String phone;
    private String description;
    private String imageUrl;
    private BigDecimal bookingPrice;

    private boolean acceptedRules;

    private ArtistApplicationStatus status;
    private String managerMessage;
    private String decidedBy;

    private Instant createdAt;
    private Instant decidedAt;
}
