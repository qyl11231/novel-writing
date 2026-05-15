package com.novelstudio.novel;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.novelstudio.chapter.ChapterEntity;
import com.novelstudio.chapter.ChapterMapper;
import com.novelstudio.common.NotFoundException;
import com.novelstudio.novel.dto.CreateNovelRequest;
import com.novelstudio.novel.dto.NovelResponse;
import com.novelstudio.novel.dto.UpdateNovelRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class NovelService {
    private static final Set<String> VALID_STAGES = Set.of("ideation", "outline", "draft", "revision", "final");

    private final NovelMapper novelMapper;
    private final ChapterMapper chapterMapper;

    public NovelService(NovelMapper novelMapper, ChapterMapper chapterMapper) {
        this.novelMapper = novelMapper;
        this.chapterMapper = chapterMapper;
    }

    public List<NovelResponse> listNovels() {
        return novelMapper.selectList(new LambdaQueryWrapper<NovelEntity>().orderByDesc(NovelEntity::getUpdatedAt))
            .stream()
            .map(this::toResponse)
            .toList();
    }

    public NovelResponse getNovel(String novelId) {
        return toResponse(findNovel(novelId));
    }

    @Transactional
    public NovelResponse createNovel(CreateNovelRequest request) {
        String stage = normalizeStage(request.stage());
        int targetWords = request.targetWords() == null ? 50000 : request.targetWords();
        LocalDateTime now = LocalDateTime.now();

        NovelEntity novel = new NovelEntity();
        novel.setId(UUID.randomUUID().toString());
        novel.setTitle(request.title());
        novel.setDescription(defaultString(request.description()));
        novel.setCategory(defaultString(request.category()));
        novel.setStage(stage);
        novel.setTargetWords(targetWords);
        novel.setCreatedAt(now);
        novel.setUpdatedAt(now);
        novelMapper.insert(novel);

        if (Boolean.TRUE.equals(request.createFirstChapter())) {
            ChapterEntity chapter = new ChapterEntity();
            chapter.setId(UUID.randomUUID().toString());
            chapter.setNovelId(novel.getId());
            chapter.setChapterNumber(1);
            chapter.setTitle("第一章");
            chapter.setContentJson("");
            chapter.setWordCount(0);
            chapter.setCreatedAt(now);
            chapter.setUpdatedAt(now);
            chapterMapper.insert(chapter);
        }

        return toResponse(novel);
    }

    @Transactional
    public NovelResponse updateNovel(String novelId, UpdateNovelRequest request) {
        NovelEntity novel = findNovel(novelId);

        if (request.title() != null) {
            if (!StringUtils.hasText(request.title())) {
                throw new IllegalArgumentException("title must not be blank");
            }
            novel.setTitle(request.title());
        }
        if (request.description() != null) {
            novel.setDescription(request.description());
        }
        if (request.category() != null) {
            novel.setCategory(request.category());
        }
        if (request.stage() != null) {
            novel.setStage(normalizeStage(request.stage()));
        }
        if (request.targetWords() != null) {
            novel.setTargetWords(request.targetWords());
        }
        novel.setUpdatedAt(LocalDateTime.now());
        novelMapper.updateById(novel);

        return toResponse(novel);
    }

    @Transactional
    public void deleteNovel(String novelId) {
        NovelEntity novel = findNovel(novelId);
        chapterMapper.delete(new LambdaQueryWrapper<ChapterEntity>().eq(ChapterEntity::getNovelId, novel.getId()));
        novelMapper.deleteById(novel.getId());
    }

    NovelEntity findNovel(String novelId) {
        NovelEntity novel = novelMapper.selectById(novelId);
        if (novel == null) {
            throw new NotFoundException("Novel not found: " + novelId);
        }
        return novel;
    }

    private NovelResponse toResponse(NovelEntity novel) {
        List<ChapterEntity> chapters = chapterMapper.selectList(
            new LambdaQueryWrapper<ChapterEntity>().eq(ChapterEntity::getNovelId, novel.getId())
        );
        int totalWords = chapters.stream()
            .map(ChapterEntity::getWordCount)
            .filter(count -> count != null)
            .mapToInt(Integer::intValue)
            .sum();

        return new NovelResponse(
            novel.getId(),
            novel.getTitle(),
            novel.getDescription(),
            novel.getCategory(),
            novel.getStage(),
            totalWords,
            novel.getTargetWords(),
            chapters.size(),
            novel.getCreatedAt(),
            novel.getUpdatedAt()
        );
    }

    private static String normalizeStage(String stage) {
        String normalized = StringUtils.hasText(stage) ? stage : "ideation";
        if (!VALID_STAGES.contains(normalized)) {
            throw new IllegalArgumentException("Invalid novel stage: " + stage);
        }
        return normalized;
    }

    private static String defaultString(String value) {
        return value == null ? "" : value;
    }
}
