package com.raveos.config;

import com.raveos.event.entity.Event;
import com.raveos.event.repository.EventRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Component
@Order(4)
public class EventExperienceInitializer implements CommandLineRunner {

    private record Experience(
            String theme,
            String artistName,
            String rules,
            List<String> images,
            String earlyBird,
            String standard,
            String vip
    ) {
    }

    private static final Map<String, Experience> EXPERIENCES = Map.of(
            "Deep House Marathon", new Experience(
                    "Six-hour deep house journey",
                    "DJ Nova",
                    "18+ only. No re-entry after 01:00. Cloakroom is mandatory for large bags. Respect the dancefloor and the sound system.",
                    List.of(
                            "https://images.unsplash.com/photo-1571266028243-d220c6c0b0c0?auto=format&fit=crop&w=1400&q=80",
                            "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1400&q=80",
                            "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=1400&q=80"
                    ), "28", "48", "95"),
            "Techno Underground", new Experience(
                    "Raw basement techno",
                    "Sofi M",
                    "Limited capacity. No photography on the dancefloor. Earplugs recommended. Last entry at 00:30.",
                    List.of(
                            "https://images.unsplash.com/photo-1574391884720-bbc3740c59d1?auto=format&fit=crop&w=1400&q=80",
                            "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1400&q=80",
                            "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1400&q=80"
                    ), "22", "40", "80"),
            "Summer Vibes Festival", new Experience(
                    "Open-air sunset festival",
                    "Lenna",
                    "Outdoor event. Bring valid ID. No glass bottles. Re-entry allowed until 21:00. Weather plan is in place.",
                    List.of(
                            "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=1400&q=80",
                            "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1400&q=80",
                            "https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?auto=format&fit=crop&w=1400&q=80"
                    ), "35", "60", "120"),
            "Student Beats Party", new Experience(
                    "Campus hip-hop night",
                    "YK Beats",
                    "Student ID recommended for the early-bird rate. No smoking indoors. Security may refuse entry after capacity is reached.",
                    List.of(
                            "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=1400&q=80",
                            "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1400&q=80",
                            "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1400&q=80"
                    ), "15", "25", "50")
    );

    private static final Experience FALLBACK = new Experience(
            "Night of sound and light",
            "RaveOS resident",
            "Valid ticket required. Follow staff instructions. No refunds after entry.",
            List.of(
                    "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1400&q=80",
                    "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1400&q=80",
                    "https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?auto=format&fit=crop&w=1400&q=80"
            ),
            "25", "45", "90"
    );

    private final EventRepository eventRepository;

    public EventExperienceInitializer(EventRepository eventRepository) {
        this.eventRepository = eventRepository;
    }

    @Override
    public void run(String... args) {
        List<Event> updated = eventRepository.findAll().stream()
                .filter(event -> event.getTheme() == null || event.getImageUrls() == null || event.getImageUrls().isEmpty())
                .peek(this::enrich)
                .toList();
        if (!updated.isEmpty()) {
            eventRepository.saveAll(updated);
        }
    }

    private void enrich(Event event) {
        Experience experience = EXPERIENCES.getOrDefault(event.getName(), FALLBACK);
        if (event.getTheme() == null) {
            event.setTheme(experience.theme());
        }
        if (event.getArtistName() == null) {
            event.setArtistName(experience.artistName());
        }
        if (event.getRules() == null) {
            event.setRules(experience.rules());
        }
        if (event.getImageUrls() == null || event.getImageUrls().isEmpty()) {
            event.setImageUrls(experience.images());
        }
        if (event.getEarlyBirdPrice() == null) {
            event.setEarlyBirdPrice(new BigDecimal(experience.earlyBird()));
        }
        if (event.getStandardPrice() == null) {
            event.setStandardPrice(new BigDecimal(experience.standard()));
        }
        if (event.getVipPrice() == null) {
            event.setVipPrice(new BigDecimal(experience.vip()));
        }
    }
}
