package com.raveos.user.dto;

import com.raveos.artistrequest.dto.ArtistBookingRequestResponse;
import com.raveos.ticket.dto.TicketResponse;

import java.time.Instant;
import java.util.List;

public record PersonalDataExportResponse(
        Instant exportedAt,
        UserResponse account,
        List<ArtistBookingRequestResponse> artistBookingRequests,
        List<TicketResponse> tickets
) {
}
