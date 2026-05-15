package com.novelstudio.novel.dto;

import java.time.LocalDateTime;

public record NovelResponse(
    String id,
    String title,
    String description,
    String category,
    String stage,
    int totalWords,
    int targetWords,
    int chapterCount,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {
}
