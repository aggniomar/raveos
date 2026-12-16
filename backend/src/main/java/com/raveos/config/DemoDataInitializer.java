package com.raveos.config;

import com.raveos.activity.entity.Activity;
import com.raveos.activity.repository.ActivityRepository;
import com.raveos.artist.entity.Artist;
import com.raveos.artist.entity.ArtistStatus;
import com.raveos.artist.repository.ArtistRepository;
import com.raveos.booking.entity.Booking;
import com.raveos.booking.entity.BookingStatus;
import com.raveos.booking.repository.BookingRepository;
import com.raveos.equipment.entity.Equipment;
import com.raveos.equipment.entity.EquipmentStatus;
import com.raveos.equipment.repository.EquipmentRepository;
import com.raveos.event.entity.Event;
import com.raveos.event.entity.EventEquipmentNeed;
import com.raveos.event.entity.EventStatus;
import com.raveos.event.repository.EventRepository;
import com.raveos.ticket.entity.Ticket;
import com.raveos.ticket.entity.TicketStatus;
import com.raveos.ticket.repository.TicketRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Seeds a coherent demo dataset so the dashboard, calendar and lists are not empty
 * during a presentation. It runs at most once, tracked by a marker document, and
 * only when raveos.demo.seed is enabled. Existing records are left untouched.
 */
@Component
@Order(2)
public class DemoDataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataInitializer.class);
    private static final String SEED_VERSION = "v1";

    private final ArtistRepository artistRepository;
    private final EquipmentRepository equipmentRepository;
    private final EventRepository eventRepository;
    private final BookingRepository bookingRepository;
    private final TicketRepository ticketRepository;
    private final ActivityRepository activityRepository;
    private final DemoSeedMarkerRepository demoSeedMarkerRepository;

    @Value("${raveos.demo.seed:false}")
    private boolean seedEnabled;

    public DemoDataInitializer(
            ArtistRepository artistRepository,
            EquipmentRepository equipmentRepository,
            EventRepository eventRepository,
            BookingRepository bookingRepository,
            TicketRepository ticketRepository,
            ActivityRepository activityRepository,
            DemoSeedMarkerRepository demoSeedMarkerRepository
    ) {
        this.artistRepository = artistRepository;
        this.equipmentRepository = equipmentRepository;
        this.eventRepository = eventRepository;
        this.bookingRepository = bookingRepository;
        this.ticketRepository = ticketRepository;
        this.activityRepository = activityRepository;
        this.demoSeedMarkerRepository = demoSeedMarkerRepository;
    }

    @Override
    public void run(String... args) {
        if (!seedEnabled) {
            return;
        }
        if (demoSeedMarkerRepository.existsByVersion(SEED_VERSION)) {
            log.info("Demo dataset {} already seeded. Skipping.", SEED_VERSION);
            return;
        }

        List<Artist> artists = seedArtists();
        List<Equipment> gear = seedEquipment();
        List<Event> events = seedEvents(gear);
        seedBookings(events, artists);
        seedTickets(events);
        seedActivities(events, artists);

        demoSeedMarkerRepository.save(DemoSeedMarker.builder()
                .version(SEED_VERSION)
                .seededAt(Instant.now())
                .build());

        log.info("Demo dataset created: {} artists, {} events, {} bookings",
                artists.size(), events.size(), bookingRepository.count());
    }

    private List<Artist> seedArtists() {
        Instant now = Instant.now();
        List<Artist> artists = List.of(
                artist("Amine Haddad", "DJ Nova", "House", "nova@raveos.com", "+212 600 110 220",
                        "Resident house DJ, opens and closes main room sets.", ArtistStatus.AVAILABLE, now),
                artist("Sofia Marino", "Sofi M", "Techno", "sofi@raveos.com", "+212 600 110 221",
                        "Techno selector known for long underground sets.", ArtistStatus.AVAILABLE, now),
                artist("Youssef Karim", "YK Beats", "Hip-Hop", "yk@raveos.com", "+212 600 110 222",
                        "Hip-hop and R&B sets, strong student crowd.", ArtistStatus.AVAILABLE, now),
                artist("Lena Petrova", "Lenna", "Trance", "lenna@raveos.com", "+212 600 110 223",
                        "Melodic trance, festival main stage experience.", ArtistStatus.AVAILABLE, now),
                artist("Marcus Silva", "Silva Live", "Afro House", "silva@raveos.com", "+212 600 110 224",
                        "Live percussion and afro house hybrid show.", ArtistStatus.AVAILABLE, now),
                artist("Nadia Cherif", "Nadz", "Deep House", "nadz@raveos.com", "+212 600 110 225",
                        "Currently on tour abroad, not bookable this season.", ArtistStatus.UNAVAILABLE, now)
        );
        return artistRepository.saveAll(artists);
    }

    private Artist artist(String name, String stageName, String genre, String email, String phone,
                          String description, ArtistStatus status, Instant now) {
        return Artist.builder()
                .name(name)
                .stageName(stageName)
                .genre(genre)
                .email(email)
                .phone(phone)
                .description(description)
                .status(status)
                .createdAt(now)
                .build();
    }

    private List<Equipment> seedEquipment() {
        return equipmentRepository.saveAll(List.of(
                equipment("Pioneer CDJ-3000", "DJ Equipment", 4, 2, EquipmentStatus.IN_USE,
                        "Main room players, two units currently on site.",
                        EquipmentImageInitializer.imageFor("Pioneer CDJ-3000")),
                equipment("Pioneer DJM-900NXS2 Mixer", "Mixers", 2, 1, EquipmentStatus.IN_USE,
                        "Club mixer used with the CDJ setup.",
                        EquipmentImageInitializer.imageFor("Pioneer DJM-900NXS2 Mixer")),
                equipment("QSC K12.2 Active Speaker", "Speakers", 8, 4, EquipmentStatus.IN_USE,
                        "Front of house speakers for medium rooms.",
                        EquipmentImageInitializer.imageFor("QSC K12.2 Active Speaker")),
                equipment("RCF SUB 8004-AS", "Speakers", 4, 4, EquipmentStatus.AVAILABLE,
                        "Subwoofers for large capacity events.",
                        EquipmentImageInitializer.imageFor("RCF SUB 8004-AS")),
                equipment("Shure SM58 Microphone", "Microphones", 10, 8, EquipmentStatus.AVAILABLE,
                        "Vocal microphones for hosts and live acts.",
                        EquipmentImageInitializer.imageFor("Shure SM58 Microphone")),
                equipment("Moving Head Light", "Lighting", 12, 6, EquipmentStatus.IN_USE,
                        "Stage lighting rig, half of the units are deployed.",
                        EquipmentImageInitializer.imageFor("Moving Head Light")),
                equipment("Fog Machine", "Lighting", 3, 0, EquipmentStatus.MAINTENANCE,
                        "Pump replacement scheduled with the supplier.",
                        EquipmentImageInitializer.imageFor("Fog Machine")),
                equipment("XLR Cable Set", "Cables", 30, 22, EquipmentStatus.AVAILABLE,
                        "Assorted lengths for stage and FOH wiring.",
                        EquipmentImageInitializer.imageFor("XLR Cable Set"))
        ));
    }

    private Equipment equipment(String name, String category, int quantity, int available,
                                EquipmentStatus status, String description, String imageUrl) {
        return Equipment.builder()
                .name(name)
                .category(category)
                .quantity(quantity)
                .availableQuantity(available)
                .status(status)
                .description(description)
                .imageUrl(imageUrl)
                .build();
    }

    private List<Event> seedEvents(List<Equipment> gear) {
        LocalDate today = LocalDate.now();
        List<Event> events = new ArrayList<>();

        events.add(event("Warehouse Sessions Vol. 3", "Industrial venue takeover with two rooms.",
                "Old Docks Warehouse, Casablanca", today.minusMonths(4).withDayOfMonth(15),
                LocalTime.of(22, 0), LocalTime.of(23, 59), EventStatus.COMPLETED, 400, 380, 365,
                kit(gear, 2, 1, 4, 2, 0, 6, 10)));
        events.add(event("Neon Nights Opening", "Season opening night with neon stage design.",
                "Club Pulse, Rabat", today.minusMonths(3).withDayOfMonth(8),
                LocalTime.of(21, 0), LocalTime.of(23, 30), EventStatus.COMPLETED, 300, 280, 291,
                kit(gear, 2, 1, 4, 0, 2, 4, 8)));
        events.add(event("Rooftop Sunset Session", "Early evening rooftop set with a relaxed crowd.",
                "Sky Terrace, Marrakech", today.minusMonths(2).withDayOfMonth(20),
                LocalTime.of(18, 0), LocalTime.of(22, 0), EventStatus.COMPLETED, 200, 180, 174,
                kit(gear, 2, 1, 2, 0, 2, 0, 6)));
        events.add(event("Afro House Night", "Live percussion and afro house programming.",
                "Beach Club Almaz, Agadir", today.minusMonths(1).withDayOfMonth(12),
                LocalTime.of(21, 30), LocalTime.of(23, 59), EventStatus.COMPLETED, 350, 320, 338,
                kit(gear, 2, 1, 4, 2, 0, 4, 8)));

        events.add(event("Deep House Marathon", "Six hour deep house programme, two DJs.",
                "Club Pulse, Rabat", today.plusDays(4),
                LocalTime.of(22, 0), LocalTime.of(23, 59), EventStatus.CONFIRMED, 500, 450, 0,
                kit(gear, 2, 1, 4, 2, 0, 6, 8)));
        events.add(event("Techno Underground", "Basement room, limited capacity techno night.",
                "The Vault, Casablanca", today.plusDays(12),
                LocalTime.of(23, 0), LocalTime.of(23, 59), EventStatus.PLANNED, 250, 200, 0,
                kit(gear, 2, 1, 4, 0, 0, 8, 6)));
        events.add(event("Summer Vibes Festival", "Outdoor festival, main stage plus second stage.",
                "Palm Gardens, Marrakech", today.plusDays(26),
                LocalTime.of(17, 0), LocalTime.of(23, 59), EventStatus.CONFIRMED, 1200, 1000, 0,
                kit(gear, 4, 2, 8, 4, 4, 12, 20)));
        events.add(event("Student Beats Party", "Student rate party with hip-hop programming.",
                "Campus Hall, Rabat", today.plusDays(38),
                LocalTime.of(20, 0), LocalTime.of(23, 0), EventStatus.PLANNED, 300, 240, 0,
                kit(gear, 2, 1, 4, 0, 2, 6, 10)));
        events.add(event("Harbour Boat Party", "Cancelled after the venue withdrew the permit.",
                "Marina Pier, Tangier", today.plusDays(20),
                LocalTime.of(16, 0), LocalTime.of(21, 0), EventStatus.CANCELLED, 150, 120, 0,
                List.of()));

        return eventRepository.saveAll(events);
    }

    private Event event(String name, String description, String location, LocalDate date,
                        LocalTime start, LocalTime end, EventStatus status,
                        int capacity, int expected, int actual, List<EventEquipmentNeed> equipment) {
        Instant now = Instant.now();
        return Event.builder()
                .name(name)
                .description(description)
                .location(location)
                .date(date)
                .startTime(start)
                .endTime(end)
                .status(status)
                .capacity(capacity)
                .expectedAttendance(expected)
                .actualAttendance(actual)
                .equipment(equipment)
                .createdAt(now)
                .updatedAt(now)
                .build();
    }

    private List<EventEquipmentNeed> kit(
            List<Equipment> gear,
            int cdj,
            int mixer,
            int speakers,
            int subs,
            int mics,
            int lights,
            int cables
    ) {
        return EventEquipmentInitializer.kit(gear, cdj, mixer, speakers, subs, mics, lights, cables);
    }

    private void seedBookings(List<Event> events, List<Artist> artists) {
        List<Booking> bookings = new ArrayList<>();

        // Past events are settled and completed.
        bookings.add(booking(events.get(0), artists.get(0), BookingStatus.COMPLETED, "2500.00",
                "Main room closing set."));
        bookings.add(booking(events.get(0), artists.get(2), BookingStatus.COMPLETED, "1800.00",
                "Second room, hip-hop programme."));
        bookings.add(booking(events.get(1), artists.get(1), BookingStatus.COMPLETED, "2200.00",
                "Opening night headliner."));
        bookings.add(booking(events.get(2), artists.get(3), BookingStatus.COMPLETED, "1500.00",
                "Sunset melodic set."));
        bookings.add(booking(events.get(3), artists.get(4), BookingStatus.COMPLETED, "2600.00",
                "Live percussion show with two musicians."));

        // Upcoming events already contracted.
        bookings.add(booking(events.get(4), artists.get(0), BookingStatus.CONFIRMED, "3200.00",
                "Contract signed, technical rider received."));
        bookings.add(booking(events.get(5), artists.get(1), BookingStatus.CONFIRMED, "2400.00",
                "Confirmed, awaiting travel details."));
        bookings.add(booking(events.get(6), artists.get(3), BookingStatus.CONFIRMED, "5000.00",
                "Festival main stage headliner."));
        bookings.add(booking(events.get(6), artists.get(4), BookingStatus.PENDING, "3500.00",
                "Second stage, fee still under negotiation."));
        bookings.add(booking(events.get(7), artists.get(2), BookingStatus.PENDING, "1200.00",
                "Student event, budget approval pending."));
        bookings.add(booking(events.get(8), artists.get(5), BookingStatus.CANCELLED, "900.00",
                "Cancelled with the event."));

        bookingRepository.saveAll(bookings);
    }

    private Booking booking(Event event, Artist artist, BookingStatus status, String amount, String notes) {
        LocalDate bookingDate = event.getDate().isAfter(LocalDate.now())
                ? event.getDate().minusDays(21)
                : event.getDate();
        Instant now = Instant.now();
        return Booking.builder()
                .eventId(event.getId())
                .artistId(artist.getId())
                .bookingDate(bookingDate)
                .status(status)
                .amount(new BigDecimal(amount))
                .notes(notes)
                .createdAt(now)
                .updatedAt(now)
                .build();
    }

    private void seedTickets(List<Event> events) {
        List<Ticket> tickets = new ArrayList<>();
        String[][] customers = {
                {"John Amrani", "john.amrani@example.com"},
                {"Alice Bennani", "alice.bennani@example.com"},
                {"Michael Brahim", "michael.brahim@example.com"},
                {"Sarah Idrissi", "sarah.idrissi@example.com"},
                {"David Ouali", "david.ouali@example.com"}
        };

        for (int i = 0; i < customers.length; i++) {
            Event past = events.get(1);
            tickets.add(ticket(past, customers[i][0], customers[i][1],
                    i % 2 == 0 ? "Standard" : "VIP",
                    i % 2 == 0 ? "150.00" : "300.00", TicketStatus.USED));
        }
        for (int i = 0; i < customers.length; i++) {
            Event upcoming = events.get(4);
            tickets.add(ticket(upcoming, customers[i][0], customers[i][1],
                    i % 3 == 0 ? "VIP" : "Standard",
                    i % 3 == 0 ? "350.00" : "180.00", TicketStatus.VALID));
        }
        tickets.add(ticket(events.get(6), "Yasmine Fadel", "yasmine.fadel@example.com",
                "Early Bird", "220.00", TicketStatus.VALID));
        tickets.add(ticket(events.get(6), "Omar Slaoui", "omar.slaoui@example.com",
                "Standard", "280.00", TicketStatus.VALID));
        tickets.add(ticket(events.get(8), "Rita Kabbaj", "rita.kabbaj@example.com",
                "Standard", "120.00", TicketStatus.CANCELLED));

        ticketRepository.saveAll(tickets);
    }

    private Ticket ticket(Event event, String customerName, String customerEmail,
                          String type, String price, TicketStatus status) {
        return Ticket.builder()
                .eventId(event.getId())
                .customerName(customerName)
                .customerEmail(customerEmail)
                .ticketType(type)
                .price(new BigDecimal(price))
                .status(status)
                .createdAt(Instant.now())
                .build();
    }

    private void seedActivities(List<Event> events, List<Artist> artists) {
        Instant now = Instant.now();
        List<Activity> activities = new ArrayList<>();
        activities.add(activity("ARTIST", "CREATED",
                "Added artist \"" + artists.get(0).getName() + "\"", now.minusSeconds(86400 * 6)));
        activities.add(activity("EQUIPMENT", "UPDATED",
                "Updated equipment \"Fog Machine\"", now.minusSeconds(86400 * 5)));
        activities.add(activity("EVENT", "CREATED",
                "Created event \"" + events.get(6).getName() + "\"", now.minusSeconds(86400 * 4)));
        activities.add(activity("BOOKING", "CREATED",
                "Created booking for event \"" + events.get(6).getName() + "\"", now.minusSeconds(86400 * 3)));
        activities.add(activity("EVENT", "UPDATED",
                "Updated event \"" + events.get(4).getName() + "\"", now.minusSeconds(86400 * 2)));
        activities.add(activity("EVENT", "CANCELLED",
                "Cancelled event \"" + events.get(8).getName() + "\"", now.minusSeconds(86400)));
        activityRepository.saveAll(activities);
    }

    private Activity activity(String type, String action, String title, Instant when) {
        return Activity.builder()
                .type(type)
                .action(action)
                .title(title)
                .actorName("RaveOS Admin")
                .actorRole("ADMIN")
                .createdAt(when)
                .build();
    }
}
