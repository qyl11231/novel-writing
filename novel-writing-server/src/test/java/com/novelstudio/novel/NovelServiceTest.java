package com.novelstudio.novel;

import com.novelstudio.chapter.ChapterMapper;
import com.novelstudio.novel.dto.CreateNovelRequest;
import com.novelstudio.novel.dto.NovelResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@Transactional
class NovelServiceTest {
    @Autowired
    private NovelService novelService;

    @Autowired
    private ChapterMapper chapterMapper;

    @Test
    void createNovelStartsInMetaSpaceByDefault() {
        NovelResponse novel = novelService.createNovel(
            new CreateNovelRequest("新作品", null, null, null, null, null)
        );

        assertThat(novel.id()).isNotBlank();
        assertThat(novel.stage()).isEqualTo("ideation");
        assertThat(novel.targetWords()).isEqualTo(50000);
        assertThat(novel.totalWords()).isZero();
        assertThat(novel.chapterCount()).isZero();

        assertThat(chapterMapper.selectList(null)).isEmpty();
    }
}
