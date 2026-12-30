package com.raveos.user.entity;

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
@Document(collection = "users")
public class User {

    @Id
    private String id;

    private String name;

    @Indexed(unique = true)
    private String email;

    private String password;

    /** Goes up when every open session must end. Older tokens then stop working. */
    private int tokenVersion;

    private Role role;

    private boolean active;

    private boolean pendingApproval;

    private Instant privacyAcceptedAt;

    private boolean marketingConsent;

    private Instant deletionRequestedAt;

    private Instant createdAt;

    public void endSessions() {
        tokenVersion++;
    }
}
