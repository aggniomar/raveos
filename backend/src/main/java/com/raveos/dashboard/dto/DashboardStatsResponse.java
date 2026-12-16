package com.raveos.dashboard.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record DashboardStatsResponse(
        long totalUsers,
        long totalEvents,
        long upcomingEvents,
        long totalArtists,
        long totalEquipment,
        long totalBookings,
        BigDecimal revenue,
        long attendance,
        Map<String, Long> eventsByStatus,
        Map<String, Long> bookingsByStatus,
        List<NamedCount> eventsPerMonth,
        List<NamedAmount> revenuePerMonth,
        List<NamedCount> attendanceByEvent,
        List<ActivityItem> recentActivity
) {
    public record NamedCount(String label, long value) {
    }

    public record NamedAmount(String label, BigDecimal value) {
    }

    public record ActivityItem(String type, String title, String status, String at) {
    }
}
