# AGENTS.md

## 项目定位

本仓库是 `Novel Studio` 的代码库。

`Novel Studio` 是一个面向单人作者的 AI / Agent 小说创作工作台，不是通用写作平台，也不是多人协作系统。

当前开发目标：

- 让写作过程流畅
- 让章节、大纲、人物、设定、时间线易于查阅
- 让 AI 输出尽量贴合当前故事方向
- 为后续任务型 agent 打好后端和数据结构基础

## 当前产品方向

请以以下文档作为产品方向的主要依据：

- [docs/产品/v0.1.md](/Users/qyl/workspace/novel-writing/docs/产品/v0.1.md)

如果代码现状与文档冲突，优先指出冲突，不要默默扩大实现范围。

## 目录与技术栈约定

本仓库采用前后端分离结构：

- `novel-writing-platform/`
  - 前端应用
  - 使用 `Next.js 16`、`React 19`、`TypeScript`、`Tailwind CSS v4`、`shadcn/ui`、`Lexical`、`Zustand`
  - 前端负责编辑体验、状态展示、交互预览和调用后端 API
- `novel-writing-server/`
  - 后端服务
  - 使用 `Java 17`、`Spring Boot 3.5.x`、`MySQL 8.x`、`MyBatis-Plus`、`Flyway`、`Spring AI`、`SSE`、`OpenAPI / Swagger`
  - 后端负责正式数据持久化、AI 上下文组装、候选结果管理、Agent 任务记录和接口契约

后端第一阶段不引入微服务、消息队列、Redis、GraphQL 或账号体系。当前项目是个人自用版，优先保持模块化单体、清晰数据边界和较低运维成本。

如后续确实需要后台异步任务、语义检索或多设备能力，再按实际需求引入：

- `Redis` 或消息队列：用于更复杂的 Agent 任务调度、重试、延迟执行
- 向量检索：优先评估 MySQL 可用能力；如果需求明显变复杂，再单独评估 PostgreSQL / pgvector 或专用向量库
- 鉴权：个人版只在必要时增加简单本地 `API_TOKEN`，不提前设计注册登录系统

前后端接口默认采用 `REST + OpenAPI`。AI 流式输出使用 `SSE`。客户端不得拼接权威 system prompt，只能提交操作意图、章节范围、选中文本和必要的用户补充指令。

## 仓库现状

当前仓库仍然保留明显的 `v0` 原型痕迹，尤其包括：

- 前端直接管理作品与参考资料数据
- `IndexedDB` 仍是当前实现中的主要存储方式
- AI 上下文构建主要在前端进行
- 参考资料 schema 与 UI 实现存在明显漂移

因此，任何新增实现都应优先减少技术债，而不是继续放大旧结构。

## 开发原则

1. 正式数据源应逐步向后端迁移。
2. 不要继续扩大前端 `IndexedDB` 作为正式存储的职责。
3. 客户端应尽量发送“意图”和“范围”，而不是拼完整权威 prompt。
4. AI 和未来 agent 的上下文组装应尽量放到服务端。
5. 一切会影响正式内容的数据写入，都必须具备可确认、可回溯能力。
6. 不要把临时 UI 状态当作长期业务状态。
7. 不要把 demo 逻辑直接升级为正式数据流。

开始中等以上开发任务前，先阅读：

- [docs/开发/开发准则.md](/Users/qyl/workspace/novel-writing/docs/开发/开发准则.md)
- [docs/开发/vibe-coding流程.md](/Users/qyl/workspace/novel-writing/docs/开发/vibe-coding流程.md)

涉及重要技术选择时，在 `docs/记录/决策记录/` 中新增或更新 ADR。涉及 AI 协作开发过程时，在 `docs/记录/AI开发记录/` 中新增记录。

## 正式内容边界

以下内容视为正式内容：

- 章节正文
- 正式人物档案
- 正式世界设定
- 正式时间线
- 正式大纲

凡是会改动这些内容的功能，都应满足：

- 可审阅
- 可确认
- 可拒绝
- 可追踪来源

如果一个新功能做不到这四点，就不要直接写正式内容。

## AI 与 Agent 约束

### 即时 AI

即时 AI 指局部写作辅助，例如：

- 润色
- 扩写
- 改写
- 续写
- 加对话
- 加描写

这类功能的要求：

- 输出先展示在预览层
- 不直接覆盖原文
- 必须允许用户选择替换、插入、放弃

### 任务型 Agent

任务型 agent 暂时仍处于产品定义阶段。

实现时必须遵守：

- agent 输出先作为候选结果存在
- 不允许 agent 直接修改正式内容
- agent 必须有明确 scope
- agent 结果必须具备任务 id 和来源信息

如果需要产品层面的 agent 角色和任务设计，不要写在本文件里，应写到 `docs` 下的架构文档中。

## 数据建模要求

开发数据模型时遵循以下规则：

1. 正式数据模型与候选数据模型分离。
2. 任务模型与正式业务模型分离。
3. 不要在多个文件中维护两套互相漂移的 schema。
4. 章节关联统一优先使用稳定 id，不使用可变显示序号作为主关联键。
5. 与 AI / agent 相关的数据，必须保留来源字段。

特别注意：

- `chapterId` 应优先于 `chapter number`
- `sourceChapterIds` 应优先于仅保留自然语言描述
- 大纲节点、时间线事件、设定条目都应有稳定 id

## 当前已知高优先级问题

在继续加功能前，优先关注这些问题：

1. `lib/db.ts` 与 `lib/references-db.ts` 各自管理一套 `IndexedDB` 生命周期，存在版本冲突风险。
2. 参考资料 schema 与 `components/editor/reference-library.tsx` 的使用字段明显不一致。
3. 字数统计的持久化逻辑存在偏差，不能直接对 Lexical JSON 字符串计字。
4. AI 抽取和“存为人物 / 设定”仍然直接写正式数据，缺少候选确认层。
5. 当前 AI 上下文构建放在前端，不适合未来后端化 agent 架构。

除非用户明确要求，否则应优先修这些结构性问题，而不是继续叠加表层功能。

## 文件关注点

开发时可以按以下职责理解主要文件：

- `app/api/ai/write/route.ts`
  - 即时 AI 写作接口
- `app/api/ai/extract/route.ts`
  - 实体抽取接口
- `components/editor/novel-editor.tsx`
  - 编辑器核心
- `components/editor/ai-selection-toolbar.tsx`
  - 选区触发 AI
- `components/editor/ai-analysis-panel.tsx`
  - 章节分析面板
- `components/editor/reference-library.tsx`
  - 参考资料 UI，当前技术债较重
- `lib/store.ts`
  - 前端编辑状态与写入逻辑
- `lib/db.ts`
  - 当前作品 / 章节 / 设置存储
- `lib/references-db.ts`
  - 当前参考资料存储
- `lib/ai-context.ts`
  - 当前 AI 上下文构建逻辑

## 修改约束

1. 不要在无说明情况下继续扩展旧的 `IndexedDB` 结构。
2. 不要新增只在前端可见、服务端不可复用的权威业务逻辑。
3. 不要把产品设计文档直接复制成实现代码。
4. 涉及 AI 的改动，优先考虑：
   - 上下文来源
   - token 成本
   - 结果确认流
   - 可回溯性
5. 涉及参考资料的改动，优先考虑：
   - schema 统一
   - 稳定 id
   - 与章节 / 大纲的关联关系

## 提交前检查

提交较大改动前，至少自查以下内容：

1. 是否引入了新的 schema 漂移。
2. 是否把正式内容和候选内容混写了。
3. 是否让客户端承担了本应在服务端完成的权威逻辑。
4. 是否保留了来源追踪信息。
5. 是否破坏了章节、人物、设定、时间线之间的关联稳定性。

## 文档放置规则

不同类型内容放在不同位置：

- 根目录 `AGENTS.md`
  - 只写仓库开发规则
- `docs/产品/`
  - 产品需求与路线图
- `docs/架构/`
  - 系统架构、agent 系统设计、数据流、API 约定
- `docs/开发/`
  - 开发准则、vibe coding 流程、任务模板、AI 开发记录模板
- `docs/学习/`
  - Java、Spring Boot、MySQL、AI 等学习笔记
- `docs/记录/AI开发记录/`
  - AI 协作开发过程、验证结果、遗留问题
- `docs/记录/决策记录/`
  - 重要技术决策 ADR

不要再把“产品里的 agent 角色设计”直接写进根目录 `AGENTS.md`。
