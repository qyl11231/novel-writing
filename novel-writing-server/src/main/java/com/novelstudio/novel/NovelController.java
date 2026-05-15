package com.novelstudio.novel;

import com.novelstudio.novel.dto.CreateNovelRequest;
import com.novelstudio.novel.dto.NovelResponse;
import com.novelstudio.novel.dto.UpdateNovelRequest;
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
@RequestMapping("/api/novels")
public class NovelController {
    private final NovelService novelService;

    public NovelController(NovelService novelService) {
        this.novelService = novelService;
    }

    @GetMapping
    public List<NovelResponse> listNovels() {
        return novelService.listNovels();
    }

    @PostMapping
    public NovelResponse createNovel(@Valid @RequestBody CreateNovelRequest request) {
        return novelService.createNovel(request);
    }

    @GetMapping("/{novelId}")
    public NovelResponse getNovel(@PathVariable String novelId) {
        return novelService.getNovel(novelId);
    }

    @PatchMapping("/{novelId}")
    public NovelResponse updateNovel(
        @PathVariable String novelId,
        @Valid @RequestBody UpdateNovelRequest request
    ) {
        return novelService.updateNovel(novelId, request);
    }

    @DeleteMapping("/{novelId}")
    public ResponseEntity<Void> deleteNovel(@PathVariable String novelId) {
        novelService.deleteNovel(novelId);
        return ResponseEntity.noContent().build();
    }
}
