package com.raveos.security;

import com.raveos.user.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;

@Service
public class JwtService {

    private static final String VERSION = "version";

    /** The account a token belongs to, and the version of that account when the token was made. */
    public record Session(String userId, int version) {
    }

    private final JwtProperties properties;

    public JwtService(JwtProperties properties) {
        this.properties = properties;
    }

    public String generateToken(User user) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(user.getId())
                .claim(VERSION, user.getTokenVersion())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusMillis(properties.getExpiration())))
                .signWith(signingKey())
                .compact();
    }

    /** Empty when the token is expired, forged or unreadable. */
    public Optional<Session> read(String token) {
        try {
            Claims claims = Jwts.parser().verifyWith(signingKey()).build().parseSignedClaims(token).getPayload();
            Integer version = claims.get(VERSION, Integer.class);
            return claims.getSubject() == null || version == null
                    ? Optional.empty()
                    : Optional.of(new Session(claims.getSubject(), version));
        } catch (JwtException | IllegalArgumentException ex) {
            return Optional.empty();
        }
    }

    private SecretKey signingKey() {
        return Keys.hmacShaKeyFor(properties.getSecret().getBytes(StandardCharsets.UTF_8));
    }
}
