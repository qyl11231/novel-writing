package com.novelstudio.chapter;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.novelstudio.chapter.dto.ChapterResponse;
import com.novelstudio.chapter.dto.CreateChapterRequest;
import com.novelstudio.chapter.dto.UpdateChapterRequest;
import com.novelstudio.common.NotFoundException;
import com.novelstudio.novel.NovelEntity;
import com.novelstudio.novel.NovelMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class ChapterService {
    private final ChapterMapper chapterMapper;
    private final NovelMapper novelMapper;

    public ChapterService(ChapterMapper chapterMapper, NovelMapper novelMapper) {
        this.chapterMapper = chapterMapper;
        this.novelMapper = novelMapper;
    }

    public List<ChapterResponse> listChapters(String novelId) {
        ensureNovelExists(novelId);
        return chaptersForNovel(novelId).stream()
            .map(this::toResponse)
            .toList();
    }

    public ChapterResponse getChapter(String chapterId) {
        return toResponse(findChapter(chapterId));
    }

    @Transactional
    public ChapterResponse createChapter(String novelId, CreateChapterRequest request) {
        ensureNovelExists(novelId);
        int nextNumber = chaptersForNovel(novelId).stream()
            .map(ChapterEntity::getChapterNumber)
            .mapToInt(Integer::intValue)
            .max()
            .orElse(0) + 1;

        LocalDateTime now = LocalDateTime.now();
        ChapterEntity chapter = new ChapterEntity();
        chapter.setId(UUID.randomUUID().toString());
        chapter.setNovelId(novelId);
        chapter.setChapterNumber(nextNumber);
        chapter.setTitle(StringUtils.hasText(request.title()) ? request.title() : "第" + nextNumber + "章");
        chapter.setContentJson("");
        chapter.setWordCount(0);
        chapter.setCreatedAt(now);
        chapter.setUpdatedAt(now);
        chapterMapper.insert(chapter);

        return toResponse(chapter);
    }

    @Transactional
    public ChapterResponse updateChapter(String chapterId, UpdateChapterRequest request) {
        ChapterEntity chapter = findChapter(chapterId);

        if (request.title() != null) {
            if (!StringUtils.hasText(request.title())) {
                throw new IllegalArgumentException("title must not be blank");
            }
            chapter.setTitle(request.title());
        }
        if (request.contentJson() != null) {
            chapter.setContentJson(request.contentJson());
        }
        if (request.wordCount() != null) {
            chapter.setWordCount(request.wordCount());
        }
        chapter.setUpdatedAt(LocalDateTime.now());
        chapterMapper.updateById(chapter);

        return toResponse(chapter);
    }

    @Transactional
    public void deleteChapter(String chapterId) {
        ChapterEntity chapter = findChapter(chapterId);
        String novelId = chapter.getNovelId();
        chapterMapper.deleteById(chapterId);

        List<ChapterEntity> remaining = chaptersForNovel(novelId);
        for (int i = 0; i < remaining.size(); i++) {
            ChapterEntity item = remaining.get(i);
            item.setChapterNumber(i + 1);
            item.setUpdatedAt(LocalDateTime.now());
            chapterMapper.updateById(item);
        }
    }

    private void ensureNovelExists(String novelId) {
        NovelEntity novel = novelMapper.selectById(novelId);
        if (novel == null) {
            throw new NotFoundException("Novel not found: " + novelId);
        }
    }

    private ChapterEntity findChapter(String chapterId) {
        ChapterEntity chapter = chapterMapper.selectById(chapterId);
        if (chapter == null) {
            throw new NotFoundException("Chapter not found: " + chapterId);
        }
        return chapter;
    }

    private List<ChapterEntity> chaptersForNovel(String novelId) {
        return chapterMapper.selectList(
            new LambdaQueryWrapper<ChapterEntity>()
                .eq(ChapterEntity::getNovelId, novelId)
                .orderByAsc(ChapterEntity::getChapterNumber)
        );
    }

    private ChapterResponse toResponse(ChapterEntity chapter) {
        return new ChapterResponse(
            chapter.getId(),
            chapter.getNovelId(),
            chapter.getChapterNumber(),
            chapter.getTitle(),
            chapter.getContentJson(),
            chapter.getWordCount(),
            chapter.getSummary(),
            chapter.getOutlineNodeId(),
            chapter.getCreatedAt(),
            chapter.getUpdatedAt()
        );
    }
}
