package com.raveos.common;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import java.util.List;
import java.util.function.Function;

/** One page of a long list. The first page is 0. */
public record PageResponse<T>(List<T> items, int page, int size, long total) {

    private static final int LONGEST = 100;

    public static <E, T> PageResponse<T> from(Page<E> page, Function<E, T> convert) {
        return new PageResponse<>(page.getContent().stream().map(convert).toList(),
                page.getNumber(), page.getSize(), page.getTotalElements());
    }

    /** The newest first. The id decides between two records of the same moment, so none is skipped. */
    public static PageRequest newestFirst(int page, int size) {
        return of(page, size, Sort.by(Sort.Direction.DESC, "createdAt", "id"));
    }

    public static PageRequest of(int page, int size, Sort sort) {
        return PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), LONGEST), sort);
    }
}
