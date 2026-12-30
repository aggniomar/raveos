package com.raveos.ticket.entity;

import java.util.List;

public enum TicketStatus {
    VALID,
    USED,
    CANCELLED,
    /** Reserved by a visitor. It holds the seats until the team confirms or the time is over. */
    PENDING,
    /** A reservation that nobody confirmed in time. Its seats are free again. */
    EXPIRED;

    /** The statuses that take a seat. */
    public static final List<TicketStatus> SEATED = List.of(PENDING, VALID, USED);

    public boolean takesSeat() {
        return SEATED.contains(this);
    }
}
