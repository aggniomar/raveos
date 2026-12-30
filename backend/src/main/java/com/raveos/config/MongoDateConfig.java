package com.raveos.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.data.convert.ReadingConverter;
import org.springframework.data.convert.WritingConverter;
import org.springframework.data.mongodb.core.convert.MongoCustomConversions;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneOffset;
import java.util.Date;
import java.util.List;

/**
 * Saves days and times in GMT. By default they follow the server's own time zone, so a date
 * saved on one computer could be read as the day before on another.
 */
@Configuration
public class MongoDateConfig {

    @Bean
    MongoCustomConversions mongoCustomConversions() {
        return new MongoCustomConversions(List.of(
                new WriteDate(), new ReadDate(), new WriteTime(), new ReadTime()));
    }

    @WritingConverter
    static class WriteDate implements Converter<LocalDate, Date> {
        @Override
        public Date convert(LocalDate day) {
            return Date.from(day.atStartOfDay(ZoneOffset.UTC).toInstant());
        }
    }

    @ReadingConverter
    static class ReadDate implements Converter<Date, LocalDate> {
        @Override
        public LocalDate convert(Date saved) {
            // Older records were saved at 23:00 GMT the day before. Noon falls on the right day for both.
            return saved.toInstant().plus(Duration.ofHours(12)).atZone(ZoneOffset.UTC).toLocalDate();
        }
    }

    @WritingConverter
    static class WriteTime implements Converter<LocalTime, Date> {
        @Override
        public Date convert(LocalTime time) {
            return Date.from(time.atDate(LocalDate.EPOCH).toInstant(ZoneOffset.UTC));
        }
    }

    @ReadingConverter
    static class ReadTime implements Converter<Date, LocalTime> {
        @Override
        public LocalTime convert(Date saved) {
            return saved.toInstant().atZone(ZoneOffset.UTC).toLocalTime();
        }
    }
}
