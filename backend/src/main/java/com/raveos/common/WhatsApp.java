package com.raveos.common;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

/** Links that open a conversation with the club, with the message already written. */
@Component
public class WhatsApp {

    /** The messages are in French: "samedi 20 mars 2027". */
    public static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("EEEE d MMMM yyyy", Locale.FRENCH);

    private final String number;

    public WhatsApp(@Value("${raveos.whatsapp.number:}") String number) {
        this.number = number.replaceAll("\\D", "");
    }

    /** Text written by a person, on one line, so it cannot add lines to a message. */
    public static String oneLine(String text) {
        return text.trim().replaceAll("[\\s\\p{Cntrl}]+", " ");
    }

    /** Null while the club has no number in the settings. */
    public String link(String message) {
        if (number.isEmpty()) {
            return null;
        }
        // A space must be %20: WhatsApp can show a "+" as it is.
        return "https://wa.me/" + number + "?text="
                + URLEncoder.encode(message, StandardCharsets.UTF_8).replace("+", "%20");
    }
}
