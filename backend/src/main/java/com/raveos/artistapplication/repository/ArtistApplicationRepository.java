package com.raveos.artistapplication.repository;

import com.raveos.artistapplication.entity.ArtistApplication;
import com.raveos.artistapplication.entity.ArtistApplicationStatus;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface ArtistApplicationRepository extends MongoRepository<ArtistApplication, String> {

    List<ArtistApplication> findAllByOrderByCreatedAtDesc();

    List<ArtistApplication> findByStatusOrderByCreatedAtDesc(ArtistApplicationStatus status);

    List<ArtistApplication> findByUserIdOrderByCreatedAtDesc(String userId);

    Optional<ArtistApplication> findFirstByUserIdAndStatusOrderByCreatedAtDesc(
            String userId,
            ArtistApplicationStatus status
    );

    List<ArtistApplication> findByDecidedBy(String decidedBy);

    boolean existsByUserIdAndStatus(String userId, ArtistApplicationStatus status);
}
