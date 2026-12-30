package com.raveos.activity.repository;

import com.raveos.activity.entity.Activity;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ActivityRepository extends MongoRepository<Activity, String> {

    List<Activity> findAllByOrderByCreatedAtDesc(Pageable pageable);

    List<Activity> findByActorIdOrTypeIn(String actorId, List<String> types);
}
