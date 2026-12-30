package com.raveos.common;

import java.security.SecureRandom;
import java.util.stream.Collectors;

/** Random references that people can read aloud, for example RC-7K4P2M. */
public final class References {

    // Without 0, O, 1, I and L, which look alike.
    private static final String LETTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
    private static final SecureRandom RANDOM = new SecureRandom();

    private References() {
    }

    public static String random(String prefix) {
        return prefix + RANDOM.ints(6, 0, LETTERS.length())
                .mapToObj(i -> String.valueOf(LETTERS.charAt(i))).collect(Collectors.joining());
    }
}
