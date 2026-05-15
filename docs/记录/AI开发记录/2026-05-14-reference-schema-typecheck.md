# 2026-05-14 参考资料 schema 类型修复记录

## 目标

承接后端一期前端 API 接入后的下一步，修复全量 TypeScript 检查被参考资料库 schema 漂移阻塞的问题。

## 根因

`components/editor/reference-library.tsx` 已经使用更丰富的参考资料模型，包括人物角色类型、人物关系显示名、世界设定扩展分类、幕/章/场景大纲层级、时间线事件排序和重要性等字段；但 `lib/references-db.ts` 仍保留较早的简化类型定义，导致 UI 与存储类型契约不一致。

## 本次完成

- 扩展 `Character` 类型，补充 `role`、`tags`、`updatedAt` 和 richer relationship 字段。
- 扩展 `WorldSetting` 类型，补充 `history`、`rules` 分类，以及 `tags`、`updatedAt`。
- 扩展 `Outline` 类型，补充 `act` 层级、`parentId`、`order`、`status`、`tags`、`updatedAt`。
- 扩展 `TimelineEvent` 类型，补充 `order` 和 `importance`。
- 修复 `reference-library.tsx` 中世界设定分类 id、横向滚动组件属性、可选排序字段和新建人物默认字段。
- 修复 `ai-context.ts` 和 `ai-analysis-panel.tsx` 的世界设定类型标签覆盖。
- 将 `shortcuts.ts` 中参考资料上下文构建的 `any[]` 改为明确参考资料类型。

## 验证结果

- 在 `novel-writing-platform/` 运行 `pnpm exec tsc --noEmit --pretty false`，通过。

## 后续提醒

本次只统一了现有前端参考资料 schema，没有把参考资料正式数据迁移到后端。按照项目方向，人物、世界设定、时间线和大纲仍应在后续阶段进入后端正式数据链路，并引入候选确认与来源追踪。
