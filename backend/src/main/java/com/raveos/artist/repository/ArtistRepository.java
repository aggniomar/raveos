package com.raveos.artist.repository;

import com.raveos.artist.entity.Artist;
import com.raveos.artist.entity.ArtistStatus;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface ArtistRepository extends MongoRepository<Artist, String> {

    List<Artist> findByGenreIgnoreCase(String genre);

    List<Artist> findByStatus(ArtistStatus status);

    List<Artist> findByNameContainingIgnoreCaseOrStageNameContainingIgnoreCase(String name, String stageName);

    Optional<Artist> findByUserId(String userId);
}
