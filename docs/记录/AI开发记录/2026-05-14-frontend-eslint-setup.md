# 2026-05-14 前端 ESLint 链路修复记录

## 目标

修复 `novel-writing-platform/` 中 `pnpm lint` 无法运行的问题，让前端具备可执行的 lint 质量门。

## 根因

`package.json` 中已有 `lint: eslint .`，但项目没有安装 `eslint`、`eslint-config-next`，也没有 `eslint.config.*` 配置文件，因此命令直接失败为 `eslint: command not found`。

## 本次完成

- 新增 `eslint` 和 `eslint-config-next` 开发依赖。
- 新增 `eslint.config.mjs`，直接使用 Next 16 导出的 flat config：`eslint-config-next/core-web-vitals` 与 `eslint-config-next/typescript`。
- 忽略 `.next/`、`node_modules/`、`out/`、`next-env.d.ts`、`tsconfig.tsbuildinfo` 和测试脚本目录。
- 暂时关闭 `react-hooks/purity` 与 `react-hooks/set-state-in-effect` 两条 React Compiler advisory 规则。当前 v0/shadcn 原型代码会被这两条规则大面积命中；先保留 Next/TypeScript 常规 lint 作为可运行质量门。
- 修复 `reference-library.tsx` 中 `loadOutlines` 在声明前被 effect 引用的 lint error。

## 验证结果

- 在 `novel-writing-platform/` 运行 `pnpm lint`，命令返回 0；当前仍有 21 个 warning，主要是未使用变量和部分 effect 依赖提醒。

## 后续提醒

后续可以单独做一次 lint warning 清理，将未使用变量移除，并逐步收紧 React Hooks 规则；不建议一次性打开 React Compiler advisory 规则作为阻断项，否则会把大量 v0/shadcn 旧组件债务混入当前后端一期工作。
