package com.raveos.booking.controller;

import com.raveos.booking.dto.BookingRequest;
import com.raveos.booking.dto.BookingResponse;
import com.raveos.booking.entity.BookingStatus;
import com.raveos.booking.service.BookingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @GetMapping
    public List<BookingResponse> list(
            @RequestParam(required = false) BookingStatus status,
            @RequestParam(required = false) String eventId
    ) {
        return bookingService.findAll(status, eventId);
    }

    @GetMapping("/{id}")
    public BookingResponse get(@PathVariable String id) {
        return bookingService.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BookingResponse create(@Valid @RequestBody BookingRequest request) {
        return bookingService.create(request);
    }

    @PutMapping("/{id}")
    public BookingResponse update(@PathVariable String id, @Valid @RequestBody BookingRequest request) {
        return bookingService.update(id, request);
    }

    @PostMapping("/{id}/cancel")
    public BookingResponse cancel(@PathVariable String id) {
        return bookingService.cancel(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id) {
        bookingService.delete(id);
    }
}
