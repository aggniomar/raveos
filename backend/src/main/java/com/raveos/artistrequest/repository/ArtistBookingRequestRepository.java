package com.raveos.artistrequest.repository;

import com.raveos.artistrequest.entity.ArtistBookingRequest;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ArtistBookingRequestRepository extends MongoRepository<ArtistBookingRequest, String> {
    List<ArtistBookingRequest> findAllByOrderByCreatedAtDesc();

    List<ArtistBookingRequest> findByUserIdOrderByCreatedAtDesc(String userId);

    List<ArtistBookingRequest> findByArtistIdOrderByCreatedAtDesc(String artistId);
}
