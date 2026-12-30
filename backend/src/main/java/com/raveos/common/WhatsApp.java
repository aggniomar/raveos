package com.raveos.common;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/** Links that open a conversation with the club, with the message already written. */
@Component
public class WhatsApp {

    private final String number;

    public WhatsApp(@Value("${raveos.whatsapp.number:}") String number) {
        this.number = number.replaceAll("\\D", "");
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
