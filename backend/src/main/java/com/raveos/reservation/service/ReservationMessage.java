package com.raveos.reservation.service;

import com.raveos.event.entity.Event;
import com.raveos.ticket.entity.Ticket;
import com.raveos.ticket.entity.TicketType;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

/** The message the visitor sends to the club. It never holds a phone number or an email. */
final class ReservationMessage {

    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("EEEE d MMMM yyyy", Locale.FRENCH);

    private ReservationMessage() {
    }

    static String of(Ticket ticket, Event event) {
        String when = DAY.format(event.getDate()) + (event.getStartTime() == null ? "" : ", " + event.getStartTime());
        return """
                Bonjour Rave Club Morocco, je veux confirmer ma réservation.
                Référence : %s
                Soirée : %s, %s
                Billets : %d x %s
                Total : %s MAD
                Nom : %s""".formatted(ticket.getReference(), event.getName(), when, ticket.getQuantity(),
                label(ticket.getTicketType()), amount(ticket.getPrice()), ticket.getCustomerName());
    }

    private static String label(String type) {
        return switch (TicketType.from(type)) {
            case EARLY_BIRD -> "Early bird";
            case STANDARD -> "Standard";
            case VIP -> "VIP";
        };
    }

    private static String amount(BigDecimal total) {
        boolean whole = total.stripTrailingZeros().scale() <= 0;
        return total.setScale(whole ? 0 : 2, RoundingMode.HALF_UP).toPlainString().replace('.', ',');
    }
}
