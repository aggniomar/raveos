package com.raveos.ticket.dto;

import java.math.BigDecimal;

/** Figures for all tickets. The revenue leaves out the cancelled ones. */
public record TicketStatsResponse(long total, long valid, long used, BigDecimal revenue) {
}
