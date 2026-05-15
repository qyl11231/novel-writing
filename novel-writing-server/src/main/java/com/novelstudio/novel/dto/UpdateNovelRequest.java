package com.novelstudio.novel.dto;

import jakarta.validation.constraints.Min;

public record UpdateNovelRequest(
    String title,
    String description,
    String category,
    String stage,
    @Min(0) Integer targetWords
) {
}
