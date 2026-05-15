package com.novelstudio.novel.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public record CreateNovelRequest(
    @NotBlank String title,
    String description,
    String category,
    String stage,
    @Min(0) Integer targetWords,
    Boolean createFirstChapter
) {
}
