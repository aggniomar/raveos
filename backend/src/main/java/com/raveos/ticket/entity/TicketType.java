package com.raveos.ticket.entity;

import com.raveos.common.ApiException;
import org.springframework.http.HttpStatus;

public enum TicketType {
    EARLY_BIRD,
    STANDARD,
    VIP;

    /** Accepts "Early Bird" as well as "EARLY_BIRD". Anything unknown is refused, never sold as STANDARD. */
    public static TicketType from(String text) {
        try {
            return valueOf(text.trim().toUpperCase().replace(' ', '_'));
        } catch (IllegalArgumentException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unknown ticket type");
        }
    }
}
