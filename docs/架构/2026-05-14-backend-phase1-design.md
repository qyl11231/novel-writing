# 后端一期：正式内容收权设计

## 目标

把作品与章节的正式数据权威来源从前端 `IndexedDB` 迁移到后端。

一期只建立最小正式内容闭环：

```txt
Next.js client -> REST API -> Spring Boot service -> MySQL
```

完成后，`Novel` 与 `Chapter` 的正式状态以后端为准。前端可以继续保留本地草稿、设置和旧参考资料兼容层，但它们不再定义作品/章节的正式状态。

## 背景

项目已经确认前后端分离：

- `novel-writing-platform/`：Next.js 前端。
- `novel-writing-server/`：Spring Boot 后端。

相关依据：

- `AGENTS.md` 要求正式数据逐步迁移到后端。
- `docs/产品/v0.1.md` 将作品、章节、编辑器列为 P0 基础能力。
- `docs/开发/开发准则.md` 要求客户端不要长期承担权威业务逻辑。
- `docs/记录/决策记录/ADR-0001-前后端技术栈.md` 已接受 Java 17、Spring Boot 3.5.x、MySQL 8.x、MyBatis-Plus、Flyway、REST、OpenAPI。

当前前端状态：

- `novel-writing-platform/lib/db.ts` 用 `IndexedDB` 存储作品、章节、草稿和设置。
- `novel-writing-platform/lib/store.ts` 直接把 `IndexedDB` 当作作品/章节 CRUD 的权威来源。
- `Novel` 内嵌 `chapters` 摘要数组，与独立章节存储重复。
- `saveContent()` 当前对 Lexical JSON 字符串计字，不能作为可信正式字数统计。

## 关键决策

采用“正式内容先收权”的路线。

完整产品定义中，正式内容包括：

- 章节正文。
- 正式人物档案。
- 正式世界设定。
- 正式时间线。
- 正式大纲。

但一期实际迁移范围只包含：

- 作品。
- 章节。
- 章节正文。
- 章节顺序号。
- 章节字数。
- 作品总字数的后端派生结果。

人物、设定、时间线、大纲仍属于正式内容，但不在一期落库范围内。一期不能把这些能力继续扩大到前端权威存储；只保持现有功能兼容，后续单独设计迁移。

## 非目标

一期不做：

- 参考资料后端化。
- AI 写作/抽取接口重构。
- AI 抽取候选确认流。
- Agent 任务系统。
- 全局搜索。
- 章节拖拽排序。
- 账号、登录、权限。
- 多设备同步。
- 导入/导出。
- 语义检索或向量库。
- 微服务、Redis、消息队列、GraphQL。

## 数据所有权规则

一期完成后：

- MySQL 是 `Novel` 与 `Chapter` 的唯一正式数据源。
- 前端可以缓存或暂存章节内容，但缓存内容必须通过后端保存后才算正式内容。
- 前端不得维护权威性的 `novel.chapters` 数组。
- 章节关联统一使用稳定 `chapterId`。
- `chapterNumber` 只用于展示和排序，不作为主关联键。
- 前端 `IndexedDB` 只作为迁移来源、草稿缓存、设置存储或兼容层，不再作为正式内容权威数据源。

## 数据模型

### `novels`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | `varchar(36)` | 是 | 后端生成 UUID |
| `title` | `varchar(200)` | 是 | 作品标题 |
| `description` | `text` | 否 | 作品简介 |
| `category` | `varchar(80)` | 否 | 类型 |
| `stage` | `varchar(32)` | 是 | `ideation`、`outline`、`draft`、`revision`、`final` |
| `target_words` | `int` | 是 | 默认 `50000` |
| `created_at` | `datetime(3)` | 是 | 后端生成 |
| `updated_at` | `datetime(3)` | 是 | 后端更新 |

不在 `novels` 表存储章节摘要数组。章节数量和总字数由查询或服务层派生。

### `chapters`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | `varchar(36)` | 是 | 后端生成 UUID |
| `novel_id` | `varchar(36)` | 是 | 关联 `novels.id` |
| `chapter_number` | `int` | 是 | 作品内展示/排序序号 |
| `title` | `varchar(200)` | 是 | 章节标题，未传时默认 `第N章` |
| `content_json` | `longtext` | 是 | Lexical JSON 序列化内容，可为空字符串 |
| `word_count` | `int` | 是 | 章节字数 |
| `summary` | `text` | 否 | 预留章节摘要 |
| `outline_node_id` | `varchar(36)` | 否 | 预留大纲节点关联 |
| `created_at` | `datetime(3)` | 是 | 后端生成 |
| `updated_at` | `datetime(3)` | 是 | 后端更新 |

索引：

- `idx_chapters_novel_id`：`novel_id`。
- `uk_chapters_novel_number`：`novel_id, chapter_number` 唯一。

删除规则：

- 删除作品时删除其章节。
- 删除章节后，由后端服务重新整理同作品下剩余章节的 `chapter_number`。

## API 契约

基础路径：`/api`

### 作品接口

`GET /api/novels`

- 返回作品列表，按 `updatedAt desc` 排序。
- 每项包含 `chapterCount` 和 `totalWords`。

`POST /api/novels`

请求：

```json
{
  "title": "新作品",
  "description": "",
  "category": "",
  "stage": "ideation",
  "targetWords": 50000,
  "createFirstChapter": true
}
```

响应：

```json
{
  "id": "uuid",
  "title": "新作品",
  "description": "",
  "category": "",
  "stage": "ideation",
  "targetWords": 50000,
  "totalWords": 0,
  "chapterCount": 1,
  "createdAt": "2026-05-14T10:00:00.000",
  "updatedAt": "2026-05-14T10:00:00.000"
}
```

`GET /api/novels/{novelId}`

- 返回单个作品，包含 `chapterCount` 和 `totalWords`。
- 不嵌入完整章节。

`PATCH /api/novels/{novelId}`

- 更新 `title`、`description`、`category`、`stage`、`targetWords`。

`DELETE /api/novels/{novelId}`

- 删除作品及其章节。

### 章节接口

`GET /api/novels/{novelId}/chapters`

- 返回指定作品的章节列表，按 `chapterNumber asc` 排序。
- 一期可以返回 `contentJson`，因为个人本地项目数据量较小。后续如果列表过重，再拆分列表 DTO 与详情 DTO。

`POST /api/novels/{novelId}/chapters`

请求：

```json
{
  "title": "第二章"
}
```

- 后端分配下一个 `chapterNumber`。
- 后端创建空 `contentJson` 和 `wordCount = 0`。

`GET /api/chapters/{chapterId}`

- 返回完整章节详情。

`PATCH /api/chapters/{chapterId}`

请求：

```json
{
  "title": "第二章",
  "contentJson": "...",
  "wordCount": 1200
}
```

- 所有字段可选。
- 更新正文时同步更新 `updatedAt`。
- 校验 `wordCount >= 0`。

`DELETE /api/chapters/{chapterId}`

- 删除章节。
- 后端重排同作品下剩余章节序号。

## DTO 形态

前端 API DTO 使用 camelCase：

```ts
type NovelDto = {
  id: string
  title: string
  description: string
  category: string
  stage: 'ideation' | 'outline' | 'draft' | 'revision' | 'final'
  totalWords: number
  targetWords: number
  chapterCount: number
  createdAt: string
  updatedAt: string
}

type ChapterDto = {
  id: string
  novelId: string
  chapterNumber: number
  title: string
  contentJson: string
  wordCount: number
  summary?: string
  outlineNodeId?: string
  createdAt: string
  updatedAt: string
}
```

前端迁移期间可以把 `chapterNumber` 适配成当前 UI 使用的 `number` 字段，但 API 命名使用 `chapterNumber`。

## 前端迁移策略

新增 API 层：

- `novel-writing-platform/lib/api-client.ts`
- `novel-writing-platform/lib/novels-api.ts`

职责：

- 统一后端 base URL。
- 统一处理 HTTP 错误。
- 统一做 DTO 与当前 store 类型之间的字段映射。

更新 `novel-writing-platform/lib/store.ts`：

- `loadNovels()` 调用 `GET /api/novels`。
- `loadNovel(id)` 调用 `GET /api/novels/{id}` 和 `GET /api/novels/{id}/chapters`。
- `loadChapter(id)` 调用 `GET /api/chapters/{id}`。
- `createNovel(title)` 调用 `POST /api/novels`，并带上 `createFirstChapter: true`。
- `updateNovel(updates)` 调用 `PATCH /api/novels/{id}`。
- `deleteNovel(id)` 调用 `DELETE /api/novels/{id}`。
- `createChapter(novelId, title)` 调用 `POST /api/novels/{novelId}/chapters`。
- `updateChapter(updates)` 调用 `PATCH /api/chapters/{id}`。
- `deleteChapter(id)` 调用 `DELETE /api/chapters/{id}` 后重新加载当前作品章节。
- `saveContent(content)` 将 `contentJson` 和 `wordCount` 提交到后端，同时可以保留本地草稿缓存。

`novel-writing-platform/lib/db.ts` 在一期后只应服务于：

- 设置。
- 本地草稿。
- 旧数据迁移兼容。
- 尚未迁移的参考资料功能。

一期完成后，`novelsDB` 与 `chaptersDB` 不再作为正式数据访问路径。

## 字数统计规则

一期应停止把 Lexical JSON 字符串本身当作正文计数来源。

推荐实现：

- `NovelEditor` 从 Lexical editor state 派生纯文本。
- 前端保存时提交 `contentJson` 和基于纯文本计算的 `wordCount`。
- 后端保存 `wordCount`，并用章节聚合结果派生作品 `totalWords`。

如果一期为了缩小改动暂时保留旧计数方式，实施计划必须包含紧随其后的修正任务，且不能把该字数视为完全可信。

## 后端模块建议

根包名建议：

`com.novelstudio`

初始模块：

- `NovelStudioApplication`
- `config`
- `common`
- `novel`
- `chapter`

职责建议：

- `novel/NovelEntity.java`：作品表映射。
- `novel/NovelMapper.java`：MyBatis-Plus mapper。
- `novel/NovelService.java`：作品业务逻辑和派生统计。
- `novel/NovelController.java`：作品 REST 接口。
- `novel/dto/*`：作品请求/响应 DTO。
- `chapter/ChapterEntity.java`：章节表映射。
- `chapter/ChapterMapper.java`：MyBatis-Plus mapper。
- `chapter/ChapterService.java`：章节 CRUD 和重排序。
- `chapter/ChapterController.java`：章节 REST 接口。
- `chapter/dto/*`：章节请求/响应 DTO。
- `common/ApiExceptionHandler.java`：校验失败和资源不存在响应。

## 校验规则

- 作品标题不能为空。
- 作品阶段必须是五个合法值之一。
- 目标字数必须大于等于 `0`。
- 章节标题应用默认值后不能为空。
- 章节字数必须大于等于 `0`。
- 章节必须属于已存在作品。
- 未知 ID 返回 `404`。
- 参数校验失败返回 `400`。

## 验证标准

后端验证：

- 后端单元测试或切片测试覆盖作品/章节核心服务。
- Flyway migration 可在本地 MySQL 或测试数据库执行。
- 后端服务可启动。
- OpenAPI 页面能看到一期接口。

前端验证：

- 前端 lint/build 通过。
- 前后端本地启动成功。
- 能创建作品。
- 创建作品后能看到第一章。
- 能创建第二章。
- 能编辑章节正文并保存。
- 刷新页面后正文从后端恢复。
- 删除章节后序号一致。
- 删除作品后作品和章节都消失。

## 风险

1. 当前 git 状态显示根目录旧文件被删除，`novel-writing-platform/` 作为未跟踪目录存在。开始实现前应先确认这次目录迁移是否要作为独立提交收口。
2. 前端当前使用数字时间戳，后端 DTO 建议使用 ISO 字符串。API adapter 需要做兼容映射。
3. 当前 UI 读取 `novel.chapters.length`，但后端不应保留嵌套章节摘要。迁移期间需要临时兼容字段或同步调整 UI。
4. 字数统计需要从纯文本计算，否则会继承当前 Lexical JSON 计数字数偏差。
5. 一期不包含自动迁移 IndexedDB 旧数据到 MySQL；如果现有本地数据重要，需要单独设计导入任务。

## 验收标准

- `novel-writing-server/` 中存在可启动的后端服务。
- Flyway 创建 `novels` 和 `chapters`。
- OpenAPI 覆盖所有一期接口。
- 前端作品/章节正式 CRUD 调用后端 API。
- 创建、加载、编辑、保存、刷新、删除正式内容都经过后端持久化。
- `IndexedDB` 不再是作品/章节正式持久化的必要条件。
- 参考资料和 AI 现有行为除必要适配外保持不变。

## 后续任务

建议一期完成后按以下顺序推进：

1. 为现有 IndexedDB 作品和章节增加显式导入到后端的工具。
2. 设计并迁移参考资料正式模型。
3. 引入 AI 候选结果表和确认/拒绝流程。
4. 将 AI 上下文组装从前端迁移到后端。
5. 增加正文与已确认参考资料的全局搜索。
