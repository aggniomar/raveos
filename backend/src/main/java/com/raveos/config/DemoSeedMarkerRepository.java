package com.raveos.config;

import org.springframework.data.mongodb.repository.MongoRepository;

public interface DemoSeedMarkerRepository extends MongoRepository<DemoSeedMarker, String> {

    boolean existsByVersion(String version);
}
