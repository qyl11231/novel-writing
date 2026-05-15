package com.novelstudio.chapter;

import com.novelstudio.chapter.dto.ChapterResponse;
import com.novelstudio.chapter.dto.CreateChapterRequest;
import com.novelstudio.chapter.dto.UpdateChapterRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class ChapterController {
    private final ChapterService chapterService;

    public ChapterController(ChapterService chapterService) {
        this.chapterService = chapterService;
    }

    @GetMapping("/novels/{novelId}/chapters")
    public List<ChapterResponse> listChapters(@PathVariable String novelId) {
        return chapterService.listChapters(novelId);
    }

    @PostMapping("/novels/{novelId}/chapters")
    public ChapterResponse createChapter(
        @PathVariable String novelId,
        @RequestBody CreateChapterRequest request
    ) {
        return chapterService.createChapter(novelId, request);
    }

    @GetMapping("/chapters/{chapterId}")
    public ChapterResponse getChapter(@PathVariable String chapterId) {
        return chapterService.getChapter(chapterId);
    }

    @PatchMapping("/chapters/{chapterId}")
    public ChapterResponse updateChapter(
        @PathVariable String chapterId,
        @Valid @RequestBody UpdateChapterRequest request
    ) {
        return chapterService.updateChapter(chapterId, request);
    }

    @DeleteMapping("/chapters/{chapterId}")
    public ResponseEntity<Void> deleteChapter(@PathVariable String chapterId) {
        chapterService.deleteChapter(chapterId);
        return ResponseEntity.noContent().build();
    }
}
