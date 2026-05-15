package com.novelstudio.chapter;

import com.novelstudio.common.NotFoundException;
import com.novelstudio.chapter.dto.ChapterResponse;
import com.novelstudio.chapter.dto.CreateChapterRequest;
import com.novelstudio.novel.NovelService;
import com.novelstudio.novel.dto.CreateNovelRequest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Transactional
class ChapterServiceTest {
    @Autowired
    private NovelService novelService;

    @Autowired
    private ChapterService chapterService;

    @Test
    void createChapterUsesNextChapterNumber() {
        String novelId = novelService.createNovel(
            new CreateNovelRequest("新作品", null, null, null, null, true)
        ).id();

        ChapterResponse chapter = chapterService.createChapter(novelId, new CreateChapterRequest(null));

        assertThat(chapter.novelId()).isEqualTo(novelId);
        assertThat(chapter.chapterNumber()).isEqualTo(2);
        assertThat(chapter.title()).isEqualTo("第2章");
        assertThat(chapter.contentJson()).isEmpty();
        assertThat(chapter.wordCount()).isZero();
    }

    @Test
    void deleteChapterRenumbersRemainingChapters() {
        String novelId = novelService.createNovel(
            new CreateNovelRequest("新作品", null, null, null, null, true)
        ).id();
        ChapterResponse second = chapterService.createChapter(novelId, new CreateChapterRequest("第二章"));
        ChapterResponse third = chapterService.createChapter(novelId, new CreateChapterRequest("第三章"));

        chapterService.deleteChapter(second.id());

        assertThat(chapterService.listChapters(novelId))
            .extracting(ChapterResponse::id, ChapterResponse::chapterNumber)
            .containsExactly(
                org.assertj.core.groups.Tuple.tuple(
                    chapterService.listChapters(novelId).get(0).id(),
                    1
                ),
                org.assertj.core.groups.Tuple.tuple(third.id(), 2)
            );
    }

    @Test
    void createChapterForMissingNovelThrowsNotFound() {
        assertThatThrownBy(() -> chapterService.createChapter("missing", new CreateChapterRequest(null)))
            .isInstanceOf(NotFoundException.class);
    }
}
