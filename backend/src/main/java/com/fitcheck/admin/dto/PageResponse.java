package com.fitcheck.admin.dto;

import java.util.List;

/** One page of a longer list. {@code page} starts at 0. */
public record PageResponse<T>(List<T> items, int page, int size, long totalItems, int totalPages) {
}
