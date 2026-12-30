package com.raveos.ticket.repository;

import com.raveos.ticket.entity.Ticket;
import com.raveos.ticket.entity.TicketStatus;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface TicketRepository extends MongoRepository<Ticket, String> {

    List<Ticket> findByEventId(String eventId);

    List<Ticket> findByStatus(TicketStatus status);

    List<Ticket> findByUserId(String userId);

    long countByStatus(TicketStatus status);

    long countByEventIdAndStatusIn(String eventId, List<TicketStatus> statuses);
}
