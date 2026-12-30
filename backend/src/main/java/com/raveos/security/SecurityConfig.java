package com.raveos.security;

import com.raveos.common.ApiException;
import com.raveos.config.CorsConfig;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import java.nio.charset.StandardCharsets;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final CorsConfig corsConfig;
    private final SecurityErrors securityErrors;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter, CorsConfig corsConfig,
                          SecurityErrors securityErrors) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.corsConfig = corsConfig;
        this.securityErrors = securityErrors;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .cors(cors -> cors.configurationSource(corsConfig.corsConfigurationSource()))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint(securityErrors)
                        .accessDeniedHandler(securityErrors))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/login",
                                "/api/auth/register/customer",
                                "/api/reservations"
                        ).permitAll()
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/uploads/**", "/api/events/public",
                                "/api/events/public/**", "/api/artists/available").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/uploads").hasAnyRole("ADMIN", "MANAGER", "ARTIST")
                        .requestMatchers("/api/users/**").hasRole("ADMIN")
                        .requestMatchers("/api/activities/**").hasAnyRole("ADMIN", "MANAGER")
                        .requestMatchers("/api/artist-booking-requests/**")
                        .hasAnyRole("ADMIN", "MANAGER", "STAFF", "ARTIST", "USER")
                        .requestMatchers(HttpMethod.POST, "/api/artist-applications").hasRole("USER")
                        .requestMatchers("/api/artist-applications/**")
                        .hasAnyRole("ADMIN", "MANAGER", "STAFF", "ARTIST", "USER")
                        .requestMatchers(HttpMethod.GET, "/api/artists/me")
                        .hasRole("ARTIST")
                        .requestMatchers(HttpMethod.POST, "/api/artists/me")
                        .hasRole("ARTIST")
                        .requestMatchers(HttpMethod.PUT, "/api/artists/me")
                        .hasRole("ARTIST")
                        .requestMatchers(HttpMethod.DELETE, "/api/artists/me")
                        .hasRole("ARTIST")
                        .requestMatchers(HttpMethod.GET, "/api/dashboard/**").hasAnyRole("ADMIN", "MANAGER", "STAFF")
                        .requestMatchers(HttpMethod.GET, "/api/events/**", "/api/artists/**", "/api/equipment/**")
                        .hasAnyRole("ADMIN", "MANAGER", "STAFF")
                        .requestMatchers("/api/events/**", "/api/artists/**", "/api/equipment/**")
                        .hasAnyRole("ADMIN", "MANAGER")
                        .requestMatchers("/api/bookings/**", "/api/tickets/**", "/api/reservations/**")
                        .hasAnyRole("ADMIN", "MANAGER", "STAFF")
                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder() {
            @Override
            protected String encodeNonNullPassword(String password) {
                // BCrypt stops at 72 bytes, and an accented letter takes two.
                if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "This password is too long");
                }
                return super.encodeNonNullPassword(password);
            }
        };
    }
}
