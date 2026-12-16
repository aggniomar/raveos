package com.raveos.config;

import com.raveos.artist.entity.Artist;
import com.raveos.artist.repository.ArtistRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Component
@Order(3)
public class ArtistPricingInitializer implements CommandLineRunner {

    private static final Map<String, BigDecimal> DEMO_PRICES = Map.of(
            "DJ Nova", new BigDecimal("650"),
            "Sofi M", new BigDecimal("900"),
            "YK Beats", new BigDecimal("550"),
            "Lenna", new BigDecimal("800"),
            "Silva Live", new BigDecimal("1100"),
            "Nadz", new BigDecimal("700")
    );

    private final ArtistRepository artistRepository;

    public ArtistPricingInitializer(ArtistRepository artistRepository) {
        this.artistRepository = artistRepository;
    }

    @Override
    public void run(String... args) {
        List<Artist> missingPrices = artistRepository.findAll().stream()
                .filter(artist -> artist.getBookingPrice() == null)
                .peek(artist -> artist.setBookingPrice(
                        DEMO_PRICES.getOrDefault(artist.getStageName(), new BigDecimal("500"))
                ))
                .toList();
        if (!missingPrices.isEmpty()) {
            artistRepository.saveAll(missingPrices);
        }
    }
}
