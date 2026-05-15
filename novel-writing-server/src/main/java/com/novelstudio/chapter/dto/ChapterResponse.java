package com.novelstudio.chapter.dto;

import java.time.LocalDateTime;

public record ChapterResponse(
    String id,
    String novelId,
    int chapterNumber,
    String title,
    String contentJson,
    int wordCount,
    String summary,
    String outlineNodeId,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {
}
