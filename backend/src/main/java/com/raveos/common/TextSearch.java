package com.raveos.common;

import java.util.Arrays;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

public final class TextSearch {

    private TextSearch() {
    }

    /** Finds the text anywhere, in small or capital letters. "early bird" also finds EARLY_BIRD. */
    public static Pattern containing(String text) {
        String words = Arrays.stream(text.trim().split("[\\s_]+"))
                .map(Pattern::quote)
                .collect(Collectors.joining("[\\s_]+"));
        return Pattern.compile(words, Pattern.CASE_INSENSITIVE);
    }
}
