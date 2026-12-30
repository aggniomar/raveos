package com.raveos.ticket.repository;

import com.raveos.ticket.entity.Ticket;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.data.mongodb.repository.Update;

import java.util.List;

public interface TicketRepository extends MongoRepository<Ticket, String> {

    List<Ticket> findByUserId(String userId);

    /** Changes only these fields, so a ticket cancelled at the same moment stays cancelled. */
    @Query("{ 'userId': ?0 }")
    @Update("{ '$set': { 'customerName': 'Deleted customer' }, '$unset': { 'userId': '', 'customerEmail': '', 'customerPhone': '', 'requestKey': '' } }")
    void forgetOwner(String userId);

    boolean existsByEventId(String eventId);
}
