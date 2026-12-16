package com.raveos.config;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

/**
 * Marks that the demo dataset was already inserted, so restarts never duplicate it.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "demo_seed")
public class DemoSeedMarker {

    @Id
    private String id;

    private String version;
    private Instant seededAt;
}
