package com.novelstudio;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class NovelControllerIntegrationTest {
    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void createsNovelListsChaptersUpdatesChapterAndDeletesNovel() throws Exception {
        String novelBody = """
            {
              "title": "新作品",
              "createFirstChapter": true
            }
            """;

        String createNovelResponse = mockMvc.perform(post("/api/novels")
                .contentType(MediaType.APPLICATION_JSON)
                .content(novelBody))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(0))
            .andExpect(jsonPath("$.data.title").value("新作品"))
            .andExpect(jsonPath("$.data.chapterCount").value(1))
            .andReturn()
            .getResponse()
            .getContentAsString();

        JsonNode novelJson = objectMapper.readTree(createNovelResponse);
        String novelId = novelJson.get("data").get("id").asText();

        mockMvc.perform(get("/api/novels"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data[0].id").value(novelId));

        String chaptersResponse = mockMvc.perform(get("/api/novels/{novelId}/chapters", novelId))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data[0].chapterNumber").value(1))
            .andReturn()
            .getResponse()
            .getContentAsString();

        String chapterId = objectMapper.readTree(chaptersResponse).get("data").get(0).get("id").asText();

        mockMvc.perform(patch("/api/chapters/{chapterId}", chapterId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "contentJson": "{\\"root\\":{}}",
                      "wordCount": 12
                    }
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.wordCount").value(12));

        mockMvc.perform(get("/api/novels/{novelId}", novelId))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.totalWords").value(12));

        mockMvc.perform(delete("/api/novels/{novelId}", novelId))
            .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/novels/{novelId}", novelId))
            .andExpect(status().isNotFound());
    }

    @Test
    void validationAndNotFoundUseExpectedStatusCodes() throws Exception {
        mockMvc.perform(post("/api/novels")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"\"}"))
            .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/novels/missing"))
            .andExpect(status().isNotFound());
    }

    @Test
    void successResponsesUseApiEnvelope() throws Exception {
        mockMvc.perform(post("/api/novels")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "title": "新作品",
                      "createFirstChapter": true
                    }
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(0))
            .andExpect(jsonPath("$.message").value("OK"))
            .andExpect(jsonPath("$.data.title").value("新作品"))
            .andExpect(jsonPath("$.data.chapterCount").value(1));

        String novelId = objectMapper.readTree(
            mockMvc.perform(post("/api/novels")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                        {
                          "title": "第二作品",
                          "createFirstChapter": true
                        }
                        """))
                .andReturn()
                .getResponse()
                .getContentAsString()
        ).get("data").get("id").asText();

        mockMvc.perform(get("/api/novels/{novelId}/chapters", novelId))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(0))
            .andExpect(jsonPath("$.data[0].chapterNumber").value(1));
    }

    @Test
    void deleteMiddleChapterRenumbersRemainingChapters() throws Exception {
        String novelId = objectMapper.readTree(mockMvc.perform(post("/api/novels")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"新作品\",\"createFirstChapter\":true}"))
            .andReturn()
            .getResponse()
            .getContentAsString()).get("data").get("id").asText();

        String secondId = objectMapper.readTree(mockMvc.perform(post("/api/novels/{novelId}/chapters", novelId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"第二章\"}"))
            .andReturn()
            .getResponse()
            .getContentAsString()).get("data").get("id").asText();

        String thirdId = objectMapper.readTree(mockMvc.perform(post("/api/novels/{novelId}/chapters", novelId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"第三章\"}"))
            .andReturn()
            .getResponse()
            .getContentAsString()).get("data").get("id").asText();

        mockMvc.perform(delete("/api/chapters/{chapterId}", secondId))
            .andExpect(status().isNoContent());

        String chaptersResponse = mockMvc.perform(get("/api/novels/{novelId}/chapters", novelId))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();

        JsonNode chapters = objectMapper.readTree(chaptersResponse);
        assertThat(chapters.get("data")).hasSize(2);
        assertThat(chapters.get("data").get(0).get("chapterNumber").asInt()).isEqualTo(1);
        assertThat(chapters.get("data").get(1).get("id").asText()).isEqualTo(thirdId);
        assertThat(chapters.get("data").get(1).get("chapterNumber").asInt()).isEqualTo(2);
    }
}
