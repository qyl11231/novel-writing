package com.novelstudio.chapter.dto;

import jakarta.validation.constraints.Min;

public record UpdateChapterRequest(
    String title,
    String contentJson,
    @Min(0) Integer wordCount
) {
}
