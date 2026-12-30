package com.raveos;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.security.autoconfigure.UserDetailsServiceAutoConfiguration;

// Accounts are in MongoDB: Spring must not create its own default user.
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class RaveosApplication {

public static void main(String[] args) {
        SpringApplication.run(RaveosApplication.class, args);
    }
}
