# 后端一期正式内容收权 Implementation Plan

> **For agentic workers:** REQUIRED: Use $subagent-driven-development (if subagents available) or $executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建立作品与章节的后端正式数据链路，让 MySQL 成为 `Novel` 和 `Chapter` 的权威数据源。

**Architecture:** 后端使用 Spring Boot 模块化单体，提供 REST + OpenAPI 契约，通过 MyBatis-Plus 访问 MySQL，并用 Flyway 管理 `novels`、`chapters` schema。前端保留 Zustand 状态层，但把作品/章节正式 CRUD 改为调用后端 API；IndexedDB 只保留草稿、设置、旧数据迁移兼容和未迁移参考资料。

**Tech Stack:** Java 17, Spring Boot 3.5.x, MySQL 8.x, MyBatis-Plus, Flyway, OpenAPI/Swagger, Next.js 16, React 19, TypeScript, Zustand, Lexical.

---

## 参考文档

- 架构设计：`docs/架构/2026-05-14-backend-phase1-design.md`
- 开发准则：`docs/开发/开发准则.md`
- Vibe Coding 流程：`docs/开发/vibe-coding流程.md`
- 技术栈 ADR：`docs/记录/决策记录/ADR-0001-前后端技术栈.md`
- 仓库规则：`AGENTS.md`

## 实施前置说明

当前仓库工作区显示根目录旧前端文件为删除状态，同时 `novel-writing-platform/` 为未跟踪目录。这是一次目录迁移形态的改动。正式实现后端一期前，应先把目录迁移作为独立主题确认和收口，否则后端代码、前端 API 迁移和目录移动会混在一个巨大 diff 里。

本计划不包含自动迁移 IndexedDB 旧数据到 MySQL。若现有本地作品数据重要，应在一期后单独做“本地数据导入后端”任务。

## 文件结构规划

### 后端新增

`novel-writing-server/`

- `pom.xml`：Maven 依赖、Java 17、Spring Boot、MyBatis-Plus、Flyway、MySQL、Validation、OpenAPI。
- `src/main/java/com/novelstudio/NovelStudioApplication.java`：应用入口。
- `src/main/resources/application.yml`：服务端口、数据库、MyBatis-Plus、Flyway 配置。
- `src/main/resources/db/migration/V1__create_novels_and_chapters.sql`：建表 migration。
- `src/main/java/com/novelstudio/common/ApiErrorResponse.java`：统一错误响应 DTO。
- `src/main/java/com/novelstudio/common/ApiExceptionHandler.java`：全局异常处理。
- `src/main/java/com/novelstudio/common/NotFoundException.java`：资源不存在异常。
- `src/main/java/com/novelstudio/config/CorsConfig.java`：本地前端调用后端所需 CORS 配置。
- `src/main/java/com/novelstudio/novel/NovelEntity.java`：作品实体。
- `src/main/java/com/novelstudio/novel/NovelMapper.java`：作品 mapper。
- `src/main/java/com/novelstudio/novel/NovelService.java`：作品业务逻辑。
- `src/main/java/com/novelstudio/novel/NovelController.java`：作品 REST API。
- `src/main/java/com/novelstudio/novel/dto/CreateNovelRequest.java`：创建作品请求。
- `src/main/java/com/novelstudio/novel/dto/UpdateNovelRequest.java`：更新作品请求。
- `src/main/java/com/novelstudio/novel/dto/NovelResponse.java`：作品响应。
- `src/main/java/com/novelstudio/chapter/ChapterEntity.java`：章节实体。
- `src/main/java/com/novelstudio/chapter/ChapterMapper.java`：章节 mapper。
- `src/main/java/com/novelstudio/chapter/ChapterService.java`：章节业务逻辑和重排序。
- `src/main/java/com/novelstudio/chapter/ChapterController.java`：章节 REST API。
- `src/main/java/com/novelstudio/chapter/dto/CreateChapterRequest.java`：创建章节请求。
- `src/main/java/com/novelstudio/chapter/dto/UpdateChapterRequest.java`：更新章节请求。
- `src/main/java/com/novelstudio/chapter/dto/ChapterResponse.java`：章节响应。

### 后端测试新增

- `novel-writing-server/src/test/java/com/novelstudio/novel/NovelServiceTest.java`
- `novel-writing-server/src/test/java/com/novelstudio/chapter/ChapterServiceTest.java`
- `novel-writing-server/src/test/java/com/novelstudio/NovelControllerIntegrationTest.java`

### 前端新增或修改

- Create `novel-writing-platform/lib/api-client.ts`：统一 `fetch`、base URL、错误处理。
- Create `novel-writing-platform/lib/novels-api.ts`：作品/章节 API DTO 和请求函数。
- Modify `novel-writing-platform/lib/store.ts`：作品/章节正式 CRUD 切到后端 API。
- Modify `novel-writing-platform/lib/db.ts`：标注 `novelsDB`、`chaptersDB` 为迁移兼容路径，正式逻辑不再调用。
- Modify `novel-writing-platform/components/editor/novel-editor.tsx`：保存时尽量提供基于纯文本的字数，而不是 Lexical JSON 字符串计数。
- Modify `novel-writing-platform/components/editor/left-sidebar.tsx`：如仍依赖 `novel.chapters.length`，改为 `chapterCount` 或当前加载的 `chapters.length`。

## Chunk 1: 收口当前目录迁移状态

### Task 1: 确认工作区迁移边界

**Files:**
- Inspect: `git status --short`
- Inspect: `novel-writing-platform/package.json`
- Inspect: `AGENTS.md`

- [ ] **Step 1: 查看当前工作区状态**

Run:

```bash
git -C /Users/qyl/workspace/novel-writing status --short
```

Expected: 看到根目录旧前端文件删除，`novel-writing-platform/` 未跟踪，文档目录未跟踪。

- [ ] **Step 2: 确认前端文件已完整位于子目录**

Run:

```bash
test -f /Users/qyl/workspace/novel-writing/novel-writing-platform/package.json
test -f /Users/qyl/workspace/novel-writing/novel-writing-platform/lib/store.ts
test -f /Users/qyl/workspace/novel-writing/novel-writing-platform/app/page.tsx
```

Expected: 三条命令退出码均为 `0`。

- [ ] **Step 3: 确认后端目录为空或仅有计划内文件**

Run:

```bash
find /Users/qyl/workspace/novel-writing/novel-writing-server -maxdepth 2 -type f | sort
```

Expected: 当前为空；若不为空，先读已有文件再调整后续任务。

- [ ] **Step 4: 收口目录迁移**

Action: 将目录迁移作为单独提交或至少单独 stage 范围处理。不要在同一个 diff 里同时引入后端一期实现。

Expected: 后续实现 diff 可以清楚区分“目录迁移”和“后端一期功能”。

## Chunk 2: 后端工程骨架

### Task 2: 创建 Spring Boot 项目骨架

**Files:**
- Create: `novel-writing-server/pom.xml`
- Create: `novel-writing-server/src/main/java/com/novelstudio/NovelStudioApplication.java`
- Create: `novel-writing-server/src/main/resources/application.yml`
- Create: `novel-writing-server/src/test/java/com/novelstudio/NovelStudioApplicationTests.java`

- [ ] **Step 1: 创建 Maven 配置**

Create `novel-writing-server/pom.xml` with:

```xml
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>

  <parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>3.5.0</version>
    <relativePath/>
  </parent>

  <groupId>com.novelstudio</groupId>
  <artifactId>novel-writing-server</artifactId>
  <version>0.1.0-SNAPSHOT</version>
  <name>novel-writing-server</name>

  <properties>
    <java.version>17</java.version>
    <mybatis-plus.version>3.5.12</mybatis-plus.version>
    <springdoc.version>2.8.8</springdoc.version>
  </properties>

  <dependencies>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-validation</artifactId>
    </dependency>
    <dependency>
      <groupId>com.baomidou</groupId>
      <artifactId>mybatis-plus-spring-boot3-starter</artifactId>
      <version>${mybatis-plus.version}</version>
    </dependency>
    <dependency>
      <groupId>org.flywaydb</groupId>
      <artifactId>flyway-core</artifactId>
    </dependency>
    <dependency>
      <groupId>org.flywaydb</groupId>
      <artifactId>flyway-mysql</artifactId>
    </dependency>
    <dependency>
      <groupId>com.mysql</groupId>
      <artifactId>mysql-connector-j</artifactId>
      <scope>runtime</scope>
    </dependency>
    <dependency>
      <groupId>org.springdoc</groupId>
      <artifactId>springdoc-openapi-starter-webmvc-ui</artifactId>
      <version>${springdoc.version}</version>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-test</artifactId>
      <scope>test</scope>
    </dependency>
    <dependency>
      <groupId>com.h2database</groupId>
      <artifactId>h2</artifactId>
      <scope>test</scope>
    </dependency>
  </dependencies>

  <build>
    <plugins>
      <plugin>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-maven-plugin</artifactId>
      </plugin>
    </plugins>
  </build>
</project>
```

- [ ] **Step 2: 创建应用入口**

Create `NovelStudioApplication.java`:

```java
package com.novelstudio;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class NovelStudioApplication {
    public static void main(String[] args) {
        SpringApplication.run(NovelStudioApplication.class, args);
    }
}
```

- [ ] **Step 3: 创建基础配置**

Create `application.yml`:

```yaml
server:
  port: 8080

spring:
  application:
    name: novel-writing-server
  datasource:
    url: ${DB_URL:jdbc:mysql://localhost:3306/novel_studio?useUnicode=true&characterEncoding=utf8&serverTimezone=UTC}
    username: ${DB_USERNAME:root}
    password: ${DB_PASSWORD:}
  flyway:
    enabled: true
    locations: classpath:db/migration

mybatis-plus:
  configuration:
    map-underscore-to-camel-case: true

springdoc:
  swagger-ui:
    path: /swagger-ui.html
```

- [ ] **Step 4: 添加启动测试**

Create `NovelStudioApplicationTests.java`:

```java
package com.novelstudio;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class NovelStudioApplicationTests {
    @Test
    void contextLoads() {
    }
}
```

- [ ] **Step 5: 运行测试**

Run:

```bash
cd /Users/qyl/workspace/novel-writing/novel-writing-server
./mvnw test
```

Expected: 如果没有 wrapper，使用 `mvn test`；测试应通过。

- [ ] **Step 6: 若没有 Maven Wrapper，补充 wrapper 或记录本地 Maven 前提**

Preferred:

```bash
cd /Users/qyl/workspace/novel-writing/novel-writing-server
mvn -N wrapper:wrapper
```

Expected: 后续命令统一可使用 `./mvnw`。如果本机无法生成 wrapper，开发记录中说明使用系统 `mvn`。

## Chunk 3: 数据库 migration 与实体

### Task 3: 创建 `novels` 和 `chapters` migration

**Files:**
- Create: `novel-writing-server/src/main/resources/db/migration/V1__create_novels_and_chapters.sql`

- [ ] **Step 1: 创建 Flyway SQL**

Create migration:

```sql
create table novels (
    id varchar(36) primary key,
    title varchar(200) not null,
    description text null,
    category varchar(80) null,
    stage varchar(32) not null,
    target_words int not null default 50000,
    created_at datetime(3) not null,
    updated_at datetime(3) not null
);

create table chapters (
    id varchar(36) primary key,
    novel_id varchar(36) not null,
    chapter_number int not null,
    title varchar(200) not null,
    content_json longtext not null,
    word_count int not null default 0,
    summary text null,
    outline_node_id varchar(36) null,
    created_at datetime(3) not null,
    updated_at datetime(3) not null,
    constraint fk_chapters_novel
        foreign key (novel_id) references novels (id)
        on delete cascade,
    constraint uk_chapters_novel_number
        unique (novel_id, chapter_number)
);

create index idx_chapters_novel_id on chapters (novel_id);
```

- [ ] **Step 2: 验证 migration 被测试加载**

Run:

```bash
cd /Users/qyl/workspace/novel-writing/novel-writing-server
mvn test
```

Expected: context test 通过，Flyway 不报 SQL 错误。

- [ ] **Step 3: 验证 Flyway 重复启动安全**

Run the same test command twice:

```bash
cd /Users/qyl/workspace/novel-writing/novel-writing-server
mvn test
mvn test
```

Expected: 第二次执行不会重复建表或报 migration checksum 异常。

### Task 4: 创建实体和 Mapper

**Files:**
- Create: `novel-writing-server/src/main/java/com/novelstudio/novel/NovelEntity.java`
- Create: `novel-writing-server/src/main/java/com/novelstudio/novel/NovelMapper.java`
- Create: `novel-writing-server/src/main/java/com/novelstudio/chapter/ChapterEntity.java`
- Create: `novel-writing-server/src/main/java/com/novelstudio/chapter/ChapterMapper.java`

- [ ] **Step 1: 创建作品实体**

Fields: `id`, `title`, `description`, `category`, `stage`, `targetWords`, `createdAt`, `updatedAt`.

Use MyBatis-Plus annotations:

```java
@TableName("novels")
public class NovelEntity {
    @TableId
    private String id;
    // fields + getters/setters
}
```

- [ ] **Step 2: 创建章节实体**

Fields: `id`, `novelId`, `chapterNumber`, `title`, `contentJson`, `wordCount`, `summary`, `outlineNodeId`, `createdAt`, `updatedAt`.

- [ ] **Step 3: 创建 Mapper**

```java
@Mapper
public interface NovelMapper extends BaseMapper<NovelEntity> {
}
```

```java
@Mapper
public interface ChapterMapper extends BaseMapper<ChapterEntity> {
}
```

- [ ] **Step 4: 运行编译测试**

Run:

```bash
cd /Users/qyl/workspace/novel-writing/novel-writing-server
mvn test
```

Expected: 编译通过。

## Chunk 4: 后端业务服务与 API

### Task 5: 先写服务层测试

**Files:**
- Create: `novel-writing-server/src/test/java/com/novelstudio/novel/NovelServiceTest.java`
- Create: `novel-writing-server/src/test/java/com/novelstudio/chapter/ChapterServiceTest.java`

- [ ] **Step 1: 写作品创建测试**

Test behavior:

- 创建作品时生成 UUID。
- 默认 stage 为 `ideation`。
- `createFirstChapter = true` 时生成第一章。
- 响应 `chapterCount = 1`，`totalWords = 0`。

- [ ] **Step 2: 写章节创建/删除测试**

Test behavior:

- 新章节使用下一个 `chapterNumber`。
- 删除中间章节后剩余章节重新编号。
- 使用不存在 novelId 创建章节时返回 not found。

- [ ] **Step 3: 运行测试确认失败**

Run:

```bash
cd /Users/qyl/workspace/novel-writing/novel-writing-server
mvn test
```

Expected: 测试因 service/dto 尚不存在而失败。

### Task 6: 实现 DTO、异常和服务层

**Files:**
- Create: `novel-writing-server/src/main/java/com/novelstudio/config/CorsConfig.java`
- Create: `novel-writing-server/src/main/java/com/novelstudio/common/NotFoundException.java`
- Create: `novel-writing-server/src/main/java/com/novelstudio/common/ApiErrorResponse.java`
- Create: `novel-writing-server/src/main/java/com/novelstudio/common/ApiExceptionHandler.java`
- Create: `novel-writing-server/src/main/java/com/novelstudio/novel/dto/CreateNovelRequest.java`
- Create: `novel-writing-server/src/main/java/com/novelstudio/novel/dto/UpdateNovelRequest.java`
- Create: `novel-writing-server/src/main/java/com/novelstudio/novel/dto/NovelResponse.java`
- Create: `novel-writing-server/src/main/java/com/novelstudio/chapter/dto/CreateChapterRequest.java`
- Create: `novel-writing-server/src/main/java/com/novelstudio/chapter/dto/UpdateChapterRequest.java`
- Create: `novel-writing-server/src/main/java/com/novelstudio/chapter/dto/ChapterResponse.java`
- Create: `novel-writing-server/src/main/java/com/novelstudio/novel/NovelService.java`
- Create: `novel-writing-server/src/main/java/com/novelstudio/chapter/ChapterService.java`

- [ ] **Step 1: 实现请求校验 DTO**

Use Jakarta Validation:

```java
public record CreateNovelRequest(
    @NotBlank String title,
    String description,
    String category,
    String stage,
    @Min(0) Integer targetWords,
    Boolean createFirstChapter
) {}
```

- [ ] **Step 2: 实现响应 DTO**

`NovelResponse` contains `id`, `title`, `description`, `category`, `stage`, `totalWords`, `targetWords`, `chapterCount`, `createdAt`, `updatedAt`.

`ChapterResponse` contains `id`, `novelId`, `chapterNumber`, `title`, `contentJson`, `wordCount`, `summary`, `outlineNodeId`, `createdAt`, `updatedAt`.

- [ ] **Step 3: 实现异常处理**

Map:

- `NotFoundException` -> `404`
- `MethodArgumentNotValidException` -> `400`
- validation constraint errors -> `400`

- [ ] **Step 4: 实现 `NovelService`**

Required methods:

- `List<NovelResponse> listNovels()`
- `NovelResponse getNovel(String novelId)`
- `NovelResponse createNovel(CreateNovelRequest request)`
- `NovelResponse updateNovel(String novelId, UpdateNovelRequest request)`
- `void deleteNovel(String novelId)`

Rules:

- Default `stage = ideation`.
- Default `targetWords = 50000`.
- Default `createFirstChapter = true`.
- Derived totals come from `chapters` queries.

- [ ] **Step 5: 实现 `ChapterService`**

Required methods:

- `List<ChapterResponse> listChapters(String novelId)`
- `ChapterResponse getChapter(String chapterId)`
- `ChapterResponse createChapter(String novelId, CreateChapterRequest request)`
- `ChapterResponse updateChapter(String chapterId, UpdateChapterRequest request)`
- `void deleteChapter(String chapterId)`

Rules:

- `chapterNumber = max(existing) + 1`
- default title is `第N章`
- default content is empty string
- after delete, renumber remaining chapters in ascending order

- [ ] **Step 6: 运行服务层测试**

Run:

```bash
cd /Users/qyl/workspace/novel-writing/novel-writing-server
mvn test
```

Expected: service tests pass.

- [ ] **Step 7: 实现本地 CORS 配置**

Create `CorsConfig.java` allowing local Next.js development origins:

```java
package com.novelstudio.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.CorsFilter;

import java.util.List;

@Configuration
public class CorsConfig {
    @Bean
    public CorsFilter corsFilter() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(List.of("http://localhost:3000", "http://127.0.0.1:3000"));
        configuration.setAllowedMethods(List.of("GET", "POST", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", configuration);
        return new CorsFilter(source);
    }
}
```

Expected: 前端本地 dev server 可以直接调用 `http://localhost:8080/api`。

### Task 7: 实现 REST Controller 和 OpenAPI

**Files:**
- Create: `novel-writing-server/src/main/java/com/novelstudio/novel/NovelController.java`
- Create: `novel-writing-server/src/main/java/com/novelstudio/chapter/ChapterController.java`
- Create: `novel-writing-server/src/test/java/com/novelstudio/NovelControllerIntegrationTest.java`

- [ ] **Step 1: 写 Controller 集成测试**

Cover:

- `POST /api/novels`
- `GET /api/novels`
- `GET /api/novels/{id}`
- `GET /api/novels/{id}/chapters`
- `PATCH /api/chapters/{id}`
- `DELETE /api/chapters/{id}`
- `DELETE /api/novels/{id}`
- unknown IDs return `404`
- blank title, invalid stage, and negative word count return `400`
- deleting a novel removes its chapters
- deleting a middle chapter keeps remaining `chapterNumber` values continuous

- [ ] **Step 2: 实现作品 Controller**

Routes:

- `GET /api/novels`
- `POST /api/novels`
- `GET /api/novels/{novelId}`
- `PATCH /api/novels/{novelId}`
- `DELETE /api/novels/{novelId}`

- [ ] **Step 3: 实现章节 Controller**

Routes:

- `GET /api/novels/{novelId}/chapters`
- `POST /api/novels/{novelId}/chapters`
- `GET /api/chapters/{chapterId}`
- `PATCH /api/chapters/{chapterId}`
- `DELETE /api/chapters/{chapterId}`

- [ ] **Step 4: 运行后端测试**

Run:

```bash
cd /Users/qyl/workspace/novel-writing/novel-writing-server
mvn test
```

Expected: all backend tests pass.

- [ ] **Step 5: 启动服务验证 OpenAPI**

Run:

```bash
cd /Users/qyl/workspace/novel-writing/novel-writing-server
mvn spring-boot:run
```

Expected:

- Server starts on `http://localhost:8080`
- Swagger UI available at `http://localhost:8080/swagger-ui.html`

- [ ] **Step 6: 手动 smoke test API**

Run:

```bash
curl -s http://localhost:8080/api/novels
```

Expected: Returns `[]` or a JSON array.

## Chunk 5: 前端 API 适配

### Task 8: 创建前端 API client

**Files:**
- Create: `novel-writing-platform/lib/api-client.ts`
- Create: `novel-writing-platform/lib/novels-api.ts`

- [ ] **Step 1: 创建 `api-client.ts`**

Implementation shape:

```ts
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8080/api'

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  if (!response.ok) {
    const message = await response.text()
    throw new Error(message || `Request failed: ${response.status}`)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}
```

- [ ] **Step 2: 创建 `novels-api.ts` DTO 和函数**

Functions:

- `listNovels()`
- `getNovel(id)`
- `createNovel(input)`
- `updateNovel(id, input)`
- `deleteNovel(id)`
- `listChapters(novelId)`
- `getChapter(id)`
- `createChapter(novelId, input)`
- `updateChapter(id, input)`
- `deleteChapter(id)`

- [ ] **Step 3: 运行前端 lint**

Run:

```bash
cd /Users/qyl/workspace/novel-writing/novel-writing-platform
pnpm lint
```

Expected: no lint errors from new API files.

- [ ] **Step 4: 验证 API base URL 可配置**

Run:

```bash
cd /Users/qyl/workspace/novel-writing/novel-writing-platform
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api pnpm lint
```

Expected: lint still passes; API client does not read server-only environment variables.

### Task 9: 将 Zustand store 切到后端 API

**Files:**
- Modify: `novel-writing-platform/lib/store.ts`
- Modify: `novel-writing-platform/components/editor/left-sidebar.tsx`
- Modify: `novel-writing-platform/lib/db.ts`

- [ ] **Step 1: 替换 store imports**

Remove formal CRUD imports from `./db`:

```ts
import { novelsDB, chaptersDB, draftsDB, settingsDB } from './db'
```

Replace with:

```ts
import { draftsDB, settingsDB } from './db'
import * as novelsApi from './novels-api'
```

- [ ] **Step 2: 更新 store 类型兼容**

Keep current UI shape temporarily:

- `Novel.chapters` may be computed from loaded `chapters` for compatibility.
- `Chapter.number` maps from API `chapterNumber`.
- API ISO timestamps map to numeric timestamps if existing UI expects numbers.
- `Novel.totalWords` maps from backend-derived `totalWords`.
- `Novel.chapters.length` must not be treated as authoritative; prefer loaded `chapters.length` or backend `chapterCount`.

- [ ] **Step 3: 更新 `loadNovels`**

Call `novelsApi.listNovels()` and map responses into current store `Novel[]`.

- [ ] **Step 4: 更新 `loadNovel`**

Call `getNovel(id)` and `listChapters(id)`, then set `currentNovel`, `chapters`, and first chapter if present.

- [ ] **Step 5: 更新 `loadChapter`**

Call `getChapter(id)` and set `currentChapter`.

- [ ] **Step 6: 更新 `createNovel`**

Call backend `createNovel({ title, createFirstChapter: true })`, then load returned novel and chapters.

- [ ] **Step 7: 更新 `updateNovel`、`deleteNovel`**

Use backend PATCH/DELETE and update local Zustand state after success.

- [ ] **Step 8: 更新 `createChapter`、`updateChapter`、`deleteChapter`**

Use backend chapter APIs. After delete, reload chapters for the current novel.

- [ ] **Step 9: 更新 `saveContent`**

Call `updateChapter(currentChapter.id, { contentJson: content, wordCount })`, then optionally save local draft.

- [ ] **Step 10: 标注 IndexedDB formal APIs 为兼容路径**

Add short comments above `novelsDB` and `chaptersDB` in `db.ts` stating they are migration compatibility helpers and not the formal source after backend phase one.

- [ ] **Step 11: 运行前端检查**

Run:

```bash
cd /Users/qyl/workspace/novel-writing/novel-writing-platform
pnpm lint
pnpm build
```

Expected: lint and build pass.

### Task 10: 修正章节字数来源

**Files:**
- Modify: `novel-writing-platform/components/editor/novel-editor.tsx`
- Modify: `novel-writing-platform/lib/store.ts`

- [ ] **Step 1: 找到 Lexical 当前保存点**

Read `NovelEditor` and identify where serialized editor state is passed to `saveContent`.

- [ ] **Step 2: 派生纯文本字数**

Use Lexical editor state read API to get text content, then count non-whitespace characters.

- [ ] **Step 3: 更新 store API**

Change `saveContent(content: string)` to accept either:

```ts
saveContent: (contentJson: string, plainText?: string) => Promise<void>
```

or a small object:

```ts
saveContent: (input: { contentJson: string; plainText?: string }) => Promise<void>
```

- [ ] **Step 4: 保存到后端**

Compute `wordCount` from `plainText` when available; fallback to old behavior only with a TODO comment.

Note: Phase 1 accepts frontend-submitted `wordCount` because this is a personal local app. Backend only validates `wordCount >= 0`. If later word count must be authoritative, add a backend text extraction/statistics task.

- [ ] **Step 5: 验证字数不再来自 JSON 字符串**

Manual check: 输入一段中文正文，确认显示/保存字数接近纯文本字符数，而不是 Lexical JSON 长度。

## Chunk 6: 联调与收尾

### Task 11: 本地端到端验证

**Files:**
- No planned code changes.

- [ ] **Step 1: 启动后端**

Run:

```bash
cd /Users/qyl/workspace/novel-writing/novel-writing-server
mvn spring-boot:run
```

Expected: backend starts at `http://localhost:8080`.

- [ ] **Step 2: 启动前端**

Run:

```bash
cd /Users/qyl/workspace/novel-writing/novel-writing-platform
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api pnpm dev
```

Expected: frontend starts, usually at `http://localhost:3000`.

- [ ] **Step 3: 验证前端能跨端口访问后端**

Open browser devtools network panel while loading the app.

Expected: Requests to `http://localhost:8080/api/novels` succeed; no CORS errors.

- [ ] **Step 4: 手动验证正式内容链路**

Manual:

- Create a novel.
- Confirm first chapter appears.
- Create a second chapter.
- Edit chapter content.
- Wait for save or trigger save.
- Refresh browser.
- Confirm content reloads from backend.
- Delete second chapter.
- Confirm numbering is stable.
- Delete novel.
- Confirm it disappears.

- [ ] **Step 5: 验证刷新不依赖 IndexedDB 正式数据**

Manual:

- Clear or ignore old `WritingStudio` novel/chapter data in browser storage.
- Refresh the page.
- Confirm backend-created novels and chapters still load.
- Confirm settings or local drafts are the only expected IndexedDB responsibilities.

- [ ] **Step 6: 验证 OpenAPI**

Open:

```txt
http://localhost:8080/swagger-ui.html
```

Expected: all Phase 1 endpoints visible.

### Task 12: 开发记录

**Files:**
- Create: `docs/记录/AI开发记录/2026-05-14-后端一期正式内容收权.md`

- [ ] **Step 1: 写开发记录**

Include:

- 任务目标。
- 实际改动。
- 验证命令和结果。
- 未做范围。
- 遗留风险。
- 下一步建议。

- [ ] **Step 2: 最终检查**

Run:

```bash
git -C /Users/qyl/workspace/novel-writing status --short
```

Expected: changes are scoped and understandable.

- [ ] **Step 3: 建议提交粒度**

Recommended commits:

1. `chore: organize frontend into platform directory`
2. `docs: add backend phase one design and plan`
3. `feat(server): add novel and chapter persistence api`
4. `feat(platform): load formal content from backend api`
5. `docs: record backend phase one development`

## 完成定义

本计划完成时必须满足：

- 后端能启动并暴露 OpenAPI。
- Flyway 能创建 `novels` 和 `chapters`。
- 后端测试通过。
- 前端 lint/build 通过。
- 前端正式作品/章节 CRUD 通过后端 API。
- 刷新页面后章节正文来自后端。
- `IndexedDB` 不再是作品/章节正式数据源。
- AI、参考资料、Agent 范围没有被扩进一期实现。
