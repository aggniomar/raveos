package com.raveos.ticket.dto;

import java.math.BigDecimal;

/** Figures for all tickets, counted in people. The revenue holds only the VALID and USED ones. */
public record TicketStatsResponse(long total, long valid, long used, BigDecimal revenue) {
}
