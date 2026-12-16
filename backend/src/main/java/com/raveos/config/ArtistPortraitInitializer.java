package com.raveos.config;

import com.raveos.artist.entity.Artist;
import com.raveos.artist.repository.ArtistRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@Order(5)
public class ArtistPortraitInitializer implements CommandLineRunner {

    private static final List<String> PORTRAITS = List.of(
            "https://images.unsplash.com/photo-1571330735066-03aaa9429d89?auto=format&fit=crop&w=900&h=1100&q=80",
            "https://images.unsplash.com/photo-1598387993441-a364f854c3e1?auto=format&fit=crop&w=900&h=1100&q=80",
            "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=900&h=1100&q=80",
            "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=900&h=1100&q=80",
            "https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=900&h=1100&q=80",
            "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=900&h=1100&q=80",
            "https://images.pexels.com/photos/1763075/pexels-photo-1763075.jpeg?auto=compress&cs=tinysrgb&w=900",
            "https://images.pexels.com/photos/2111015/pexels-photo-2111015.jpeg?auto=compress&cs=tinysrgb&w=900"
    );

    private final ArtistRepository artistRepository;

    public ArtistPortraitInitializer(ArtistRepository artistRepository) {
        this.artistRepository = artistRepository;
    }

    @Override
    public void run(String... args) {
        List<Artist> artists = artistRepository.findAll();
        boolean changed = false;
        for (int i = 0; i < artists.size(); i++) {
            Artist artist = artists.get(i);
            if (artist.getImageUrl() == null || artist.getImageUrl().isBlank()) {
                artist.setImageUrl(PORTRAITS.get(i % PORTRAITS.size()));
                changed = true;
            }
        }
        if (changed) {
            artistRepository.saveAll(artists);
        }
    }
}
