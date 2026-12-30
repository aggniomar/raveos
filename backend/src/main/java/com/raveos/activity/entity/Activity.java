package com.raveos.activity.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "activities")
public class Activity {

    @Id
    private String id;

    private String type;
    private String action;
    private String title;
    private String actorId;
    private String actorName;
    private String actorRole;
    /** The database erases the record one year after this. The privacy policy says so. */
    @Indexed(expireAfter = "365d")
    private Instant createdAt;
}
