# 2026-05-14 后端一期 API 前端接入记录

## 目标

根据 `docs/架构/2026-05-14-backend-phase1-design.md` 和 `docs/开发/2026-05-14-backend-phase1-implementation-plan.md`，继续推进后端一期正式内容收权，让前端作品与章节正式 CRUD 通过后端 REST API 完成。

## 本次完成

- 新增前端统一 API 请求层 `novel-writing-platform/lib/api-client.ts`。
- 新增作品与章节 API 适配层 `novel-writing-platform/lib/novels-api.ts`。
- 新增 DTO 映射模块 `novel-writing-platform/lib/novels-mappers.ts`，把后端 `chapterNumber`、`contentJson`、ISO 时间等字段映射回当前前端 `Chapter.number`、`Chapter.content`、毫秒时间戳。
- 将 `novel-writing-platform/lib/store.ts` 中作品与章节正式 CRUD 从 IndexedDB 改为调用后端 API。
- 保留 IndexedDB 的本地设置与草稿保存能力，`novelsDB`、`chaptersDB` 标注为旧数据迁移兼容路径。
- 自动保存改为提交 Lexical JSON 正文，同时基于 Lexical 纯文本计算字数，避免用 JSON 字符串长度计字。
- 侧边栏书架优先展示后端返回的 `chapterCount`。
- 增加 `novel-writing-server/target/` 忽略规则，避免 Maven 构建产物进入版本控制。

## 验证结果

- 后端：在 `novel-writing-server/` 运行 `./mvnw test`，结果为 8 个测试通过，0 失败，0 错误。
- 前端映射：在 `novel-writing-platform/` 运行 `node --experimental-strip-types --test tests/novels-mappers.test.mjs`，结果为 2 个测试通过。
- 前端类型局部检查：运行 `pnpm exec tsc --noEmit --pretty false` 并筛选本次修改文件，`lib/store.ts`、`lib/api-client.ts`、`lib/novels-api.ts`、`lib/novels-mappers.ts`、`components/editor/novel-editor.tsx`、`components/editor/left-sidebar.tsx` 未出现 TypeScript 错误。

## 已知问题

- 全量 `pnpm exec tsc --noEmit` 仍失败，失败点主要在既有 `components/editor/reference-library.tsx` 与 `lib/references-db.ts` schema 漂移，以及 `lib/shortcuts.ts` 的隐式 `any`。这与 `AGENTS.md` 中记录的参考资料 schema 高优先级技术债一致。
- `pnpm lint` 当前无法运行，因为 `package.json` 脚本调用 `eslint .`，但前端依赖中没有安装 `eslint`。
- 本次没有实现 IndexedDB 旧作品数据导入后端；如本地已有重要作品，需要后续单独做导入工具。

## 下一步建议

优先处理参考资料 schema 与 UI 使用字段漂移，让全量 TypeScript 检查恢复可用；随后补前端 API 失败态 UI 和本地旧数据导入后端流程。
