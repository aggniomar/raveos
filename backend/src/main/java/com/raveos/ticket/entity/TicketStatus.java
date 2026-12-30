package com.raveos.ticket.entity;

import java.util.List;

public enum TicketStatus {
    VALID,
    USED,
    CANCELLED;

    /** The statuses that take a seat. */
    public static final List<TicketStatus> SEATED = List.of(VALID, USED);

    public boolean takesSeat() {
        return SEATED.contains(this);
    }
}
