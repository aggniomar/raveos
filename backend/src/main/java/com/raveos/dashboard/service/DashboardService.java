package com.raveos.dashboard.service;

import com.raveos.artist.entity.Artist;
import com.raveos.artist.repository.ArtistRepository;
import com.raveos.booking.entity.Booking;
import com.raveos.booking.entity.BookingStatus;
import com.raveos.booking.repository.BookingRepository;
import com.raveos.dashboard.dto.DashboardStatsResponse;
import com.raveos.dashboard.dto.DashboardStatsResponse.ActivityItem;
import com.raveos.dashboard.dto.DashboardStatsResponse.NamedAmount;
import com.raveos.dashboard.dto.DashboardStatsResponse.NamedCount;
import com.raveos.equipment.repository.EquipmentRepository;
import com.raveos.event.entity.Event;
import com.raveos.event.entity.EventStatus;
import com.raveos.event.repository.EventRepository;
import com.raveos.event.service.EventService;
import com.raveos.user.entity.Role;
import com.raveos.user.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class DashboardService {

    private static final DateTimeFormatter MONTH_LABEL = DateTimeFormatter.ofPattern("MMM yyyy");

    private final UserRepository userRepository;
    private final EventRepository eventRepository;
    private final ArtistRepository artistRepository;
    private final EquipmentRepository equipmentRepository;
    private final BookingRepository bookingRepository;
    private final EventService eventService;
    private final Clock clock;

    public DashboardService(
            UserRepository userRepository,
            EventRepository eventRepository,
            ArtistRepository artistRepository,
            EquipmentRepository equipmentRepository,
            BookingRepository bookingRepository,
            EventService eventService,
            Clock clock
    ) {
        this.userRepository = userRepository;
        this.eventRepository = eventRepository;
        this.artistRepository = artistRepository;
        this.equipmentRepository = equipmentRepository;
        this.bookingRepository = bookingRepository;
        this.eventService = eventService;
        this.clock = clock;
    }

    public DashboardStatsResponse build(Role role) {
        List<Event> events = eventRepository.findAll();
        List<Booking> bookings = bookingRepository.findAll();

        long totalUsers = role == Role.STAFF ? 0 : userRepository.count();
        long upcomingEvents = eventService.upcoming().size();
        BigDecimal revenue = bookings.stream()
                .filter(booking -> booking.getStatus() == BookingStatus.CONFIRMED
                        || booking.getStatus() == BookingStatus.COMPLETED)
                .map(booking -> booking.getAmount() == null ? BigDecimal.ZERO : booking.getAmount())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long attendance = events.stream()
                .mapToLong(event -> event.getActualAttendance() == null ? 0 : event.getActualAttendance())
                .sum();

        Map<String, Long> eventsByStatus = Arrays.stream(EventStatus.values())
                .collect(Collectors.toMap(Enum::name, eventRepository::countByStatus, (a, b) -> a, LinkedHashMap::new));
        Map<String, Long> bookingsByStatus = Arrays.stream(BookingStatus.values())
                .collect(Collectors.toMap(Enum::name, bookingRepository::countByStatus, (a, b) -> a, LinkedHashMap::new));

        return new DashboardStatsResponse(
                totalUsers,
                events.size(),
                upcomingEvents,
                artistRepository.count(),
                equipmentRepository.count(),
                bookings.size(),
                role == Role.STAFF ? BigDecimal.ZERO : revenue,
                attendance,
                eventsByStatus,
                bookingsByStatus,
                eventsPerMonth(events),
                role == Role.STAFF ? List.of() : revenuePerMonth(bookings),
                attendanceByEvent(events),
                recentActivity(events, bookings, role)
        );
    }

    private List<NamedCount> eventsPerMonth(List<Event> events) {
        Map<YearMonth, Long> counts = new LinkedHashMap<>();
        YearMonth current = YearMonth.now(clock).minusMonths(5);
        for (int i = 0; i < 6; i++) {
            counts.put(current, 0L);
            current = current.plusMonths(1);
        }
        events.stream()
                .filter(event -> event.getDate() != null)
                .forEach(event -> {
                    YearMonth month = YearMonth.from(event.getDate());
                    if (counts.containsKey(month)) {
                        counts.put(month, counts.get(month) + 1);
                    }
                });
        return counts.entrySet().stream()
                .map(entry -> new NamedCount(entry.getKey().format(MONTH_LABEL), entry.getValue()))
                .toList();
    }

    private List<NamedAmount> revenuePerMonth(List<Booking> bookings) {
        Map<YearMonth, BigDecimal> amounts = new LinkedHashMap<>();
        YearMonth current = YearMonth.now(clock).minusMonths(5);
        for (int i = 0; i < 6; i++) {
            amounts.put(current, BigDecimal.ZERO);
            current = current.plusMonths(1);
        }
        bookings.stream()
                .filter(booking -> booking.getBookingDate() != null)
                .filter(booking -> booking.getStatus() == BookingStatus.CONFIRMED
                        || booking.getStatus() == BookingStatus.COMPLETED)
                .forEach(booking -> {
                    YearMonth month = YearMonth.from(booking.getBookingDate());
                    if (amounts.containsKey(month)) {
                        BigDecimal currentAmount = amounts.get(month);
                        amounts.put(month, currentAmount.add(
                                booking.getAmount() == null ? BigDecimal.ZERO : booking.getAmount()));
                    }
                });
        return amounts.entrySet().stream()
                .map(entry -> new NamedAmount(entry.getKey().format(MONTH_LABEL), entry.getValue()))
                .toList();
    }

    private List<NamedCount> attendanceByEvent(List<Event> events) {
        return events.stream()
                .filter(event -> event.getActualAttendance() != null && event.getActualAttendance() > 0)
                .sorted(Comparator.comparing(Event::getDate, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(6)
                .map(event -> new NamedCount(
                        event.getName(),
                        event.getActualAttendance()
                ))
                .toList();
    }

    private List<ActivityItem> recentActivity(List<Event> events, List<Booking> bookings, Role role) {
        Map<String, String> eventNames = events.stream()
                .filter(event -> event.getId() != null && event.getName() != null)
                .collect(Collectors.toMap(Event::getId, Event::getName, (a, b) -> a));
        Map<String, String> artistNames = artistRepository.findAll().stream()
                .filter(artist -> artist.getId() != null && artist.getName() != null)
                .collect(Collectors.toMap(Artist::getId, Artist::getName, (a, b) -> a));

        List<ActivityItem> items = new ArrayList<>();
        events.stream()
                .sorted(Comparator.comparing(Event::getUpdatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(5)
                .forEach(event -> items.add(new ActivityItem(
                        "EVENT",
                        event.getName(),
                        event.getStatus() == null ? "" : event.getStatus().name(),
                        event.getUpdatedAt() == null ? "" : event.getUpdatedAt().toString()
                )));
        bookings.stream()
                .sorted(Comparator.comparing(Booking::getUpdatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(5)
                .forEach(booking -> items.add(new ActivityItem(
                        "BOOKING",
                        bookingLabel(booking, eventNames, artistNames),
                        booking.getStatus() == null ? "" : booking.getStatus().name(),
                        booking.getUpdatedAt() == null ? "" : booking.getUpdatedAt().toString()
                )));
        return items.stream()
                .sorted(Comparator.comparing(ActivityItem::at).reversed())
                .limit(role == Role.STAFF ? 5 : 8)
                .toList();
    }

    private String bookingLabel(Booking booking, Map<String, String> eventNames, Map<String, String> artistNames) {
        String artist = artistNames.get(booking.getArtistId());
        String event = eventNames.get(booking.getEventId());
        if (artist != null && event != null) {
            return artist + " · " + event;
        }
        if (event != null) {
            return "Booking · " + event;
        }
        if (artist != null) {
            return "Booking · " + artist;
        }
        return "Booking";
    }
}
