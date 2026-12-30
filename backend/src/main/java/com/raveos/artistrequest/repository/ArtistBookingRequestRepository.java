package com.raveos.artistrequest.repository;

import com.raveos.artistrequest.entity.ArtistBookingRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ArtistBookingRequestRepository extends MongoRepository<ArtistBookingRequest, String> {
    List<ArtistBookingRequest> findByUserIdOrderByCreatedAtDesc(String userId);

    Page<ArtistBookingRequest> findByArtistId(String artistId, Pageable pageable);
}
