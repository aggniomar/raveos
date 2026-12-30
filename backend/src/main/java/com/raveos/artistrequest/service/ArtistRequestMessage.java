package com.raveos.artistrequest.service;

import com.raveos.artistrequest.entity.ArtistBookingRequest;
import com.raveos.common.WhatsApp;

/** The message the customer sends to the club. The email and the description stay in the back office. */
final class ArtistRequestMessage {

    private ArtistRequestMessage() {
    }

    static String of(ArtistBookingRequest request) {
        return """
                Bonjour Rave Club Morocco, je veux réserver un artiste.
                Référence : %s
                Artiste : %s
                Date : %s
                Lieu : %s""".formatted(request.getReference(), WhatsApp.oneLine(request.getArtistName()),
                WhatsApp.DAY.format(request.getEventDate()), WhatsApp.oneLine(request.getLocation()));
    }
}
