package com.raveos.booking.repository;

import com.raveos.booking.entity.Booking;
import com.raveos.booking.entity.BookingStatus;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface BookingRepository extends MongoRepository<Booking, String> {

    List<Booking> findByStatus(BookingStatus status);

    List<Booking> findByEventId(String eventId);

    List<Booking> findByEventIdAndStatus(String eventId, BookingStatus status);

    long countByStatus(BookingStatus status);

    List<Booking> findByArtistIdAndStatusIn(String artistId, List<BookingStatus> statuses);
}
