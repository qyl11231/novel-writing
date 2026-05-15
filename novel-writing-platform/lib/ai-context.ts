// AI 上下文构建器：把参考资料、当前章节、当前内容打包成 AI 可理解的 system prompt
// 这是创作闭环的核心：让 AI 真正"知道"你的故事

import { charactersDB, worldSettingsDB, outlinesDB, timelinesDB } from './references-db'
import type { Character, WorldSetting, Outline, Timeline } from './references-db'
import type { Novel, Chapter } from './db'

export interface CreativeContext {
  novel: Novel | null
  chapter: Chapter | null
  characters: Character[]
  worldSettings: WorldSetting[]
  outlines: Outline[]
  timelines: Timeline[]
  // 与当前文本相关的子集（用于精简上下文）
  relevantCharacters: Character[]
  relevantSettings: WorldSetting[]
}

/**
 * 收集小说的全部参考资料
 */
export async function loadFullContext(
  novel: Novel | null,
  chapter: Chapter | null
): Promise<CreativeContext> {
  if (!novel) {
    return {
      novel: null,
      chapter,
      characters: [],
      worldSettings: [],
      outlines: [],
      timelines: [],
      relevantCharacters: [],
      relevantSettings: [],
    }
  }

  const [characters, worldSettings, outlines, timelines] = await Promise.all([
    charactersDB.getByNovelId(novel.id),
    worldSettingsDB.getByNovelId(novel.id),
    outlinesDB.getByNovelId(novel.id),
    timelinesDB.getByNovelId(novel.id),
  ])

  return {
    novel,
    chapter,
    characters,
    worldSettings,
    outlines,
    timelines,
    relevantCharacters: characters,
    relevantSettings: worldSettings,
  }
}

/**
 * 智能筛选：根据当前文本提取相关的人物和设定
 * 通过名称匹配，避免无关上下文占用 AI token
 */
export function filterRelevantContext(
  context: CreativeContext,
  currentText: string
): CreativeContext {
  if (!currentText || currentText.length < 20) {
    return {
      ...context,
      relevantCharacters: context.characters.slice(0, 5),
      relevantSettings: context.worldSettings.slice(0, 3),
    }
  }

  // 匹配名字出现的人物
  const relevantCharacters = context.characters.filter((c) => {
    const names = [c.name, c.chineseName].filter(Boolean) as string[]
    return names.some((n) => currentText.includes(n))
  })

  // 匹配设定名称
  const relevantSettings = context.worldSettings.filter((s) => {
    return currentText.includes(s.name)
  })

  return {
    ...context,
    // 至少保留主角的核心人物，避免完全无上下文
    relevantCharacters:
      relevantCharacters.length > 0
        ? relevantCharacters
        : context.characters.slice(0, 3),
    relevantSettings:
      relevantSettings.length > 0
        ? relevantSettings
        : context.worldSettings.slice(0, 2),
  }
}

/**
 * 构建 system prompt：把上下文转成 AI 可读的指令
 */
export function buildSystemPrompt(context: CreativeContext): string {
  const parts: string[] = []

  parts.push('你是一位资深小说创作助理，擅长协助作者完成富有创造性、风格统一的写作。')
  parts.push('请严格遵守以下作品设定，所有输出必须与设定一致，不得自相矛盾。')

  if (context.novel) {
    parts.push(`\n# 作品信息`)
    parts.push(`标题：${context.novel.title}`)
    if (context.novel.description) {
      parts.push(`简介：${context.novel.description}`)
    }
    if (context.novel.category) {
      parts.push(`类型：${context.novel.category}`)
    }
  }

  if (context.chapter) {
    parts.push(`\n# 当前章节`)
    parts.push(`第${context.chapter.number}章：${context.chapter.title}`)
  }

  if (context.relevantCharacters.length > 0) {
    parts.push(`\n# 相关人物（必须符合以下设定）`)
    context.relevantCharacters.forEach((c) => {
      const lines: string[] = []
      lines.push(`## ${c.name}${c.chineseName ? `（${c.chineseName}）` : ''}`)
      if (c.age) lines.push(`年龄：${c.age}`)
      if (c.gender) lines.push(`性别：${c.gender}`)
      if (c.personality.length > 0) {
        lines.push(`性格：${c.personality.join('、')}`)
      }
      if (c.appearance) lines.push(`外貌：${c.appearance}`)
      if (c.background) lines.push(`背景：${c.background}`)
      parts.push(lines.join('\n'))
    })
  }

  if (context.relevantSettings.length > 0) {
    parts.push(`\n# 相关世界设定（必须遵守）`)
    context.relevantSettings.forEach((s) => {
      const lines: string[] = []
      lines.push(`## ${s.name}（${settingTypeLabel(s.type)}）`)
      lines.push(s.description)
      if (s.rules && s.rules.length > 0) {
        lines.push(`规则限制：`)
        s.rules.forEach((r) => lines.push(`- ${r}`))
      }
      parts.push(lines.join('\n'))
    })
  }

  if (context.outlines.length > 0) {
    const macroOutline = context.outlines.find((o) => o.level === 'macro')
    if (macroOutline) {
      parts.push(`\n# 故事大纲`)
      parts.push(macroOutline.summary)
    }
  }

  parts.push(`\n# 创作要求`)
  parts.push('- 输出风格保持一致，避免突兀转换')
  parts.push('- 不要解释你做了什么，直接输出小说正文')
  parts.push('- 不使用 markdown 标记（除非用户明确要求）')
  parts.push('- 中文写作，避免翻译腔')

  return parts.join('\n')
}

function settingTypeLabel(type: WorldSetting['type']): string {
  const labels: Record<WorldSetting['type'], string> = {
    magic: '力量体系',
    technology: '科技',
    politics: '政治势力',
    culture: '文化习俗',
    geography: '地理',
    history: '历史',
    rules: '世界规则',
    other: '其他',
  }
  return labels[type]
}

/**
 * 构建针对特定 AI 操作的 user prompt
 */
export function buildActionPrompt(
  action: AIAction,
  selectedText: string,
  customInstruction?: string
): string {
  switch (action) {
    case 'polish':
      return `请润色以下段落，使其文笔更流畅优美，保留原意和情节：\n\n${selectedText}`
    case 'expand':
      return `请扩写以下段落，增加细节描写、人物心理或环境氛围，保留原有情节走向：\n\n${selectedText}`
    case 'rewrite':
      return `请改写以下段落，用不同的表达方式呈现相同情节${customInstruction ? '。要求：' + customInstruction : ''}：\n\n${selectedText}`
    case 'continue':
      return `请基于以下内容自然续写约200字${customInstruction ? '。要求：' + customInstruction : ''}：\n\n${selectedText}`
    case 'dialogue':
      return `请为以下场景补充人物对话，要符合人物性格设定：\n\n${selectedText}`
    case 'describe':
      return `请为以下场景补充环境/景物描写：\n\n${selectedText}`
    case 'custom':
      return `${customInstruction || '请处理以下文本'}：\n\n${selectedText}`
    default:
      return selectedText
  }
}

export type AIAction =
  | 'polish'
  | 'expand'
  | 'rewrite'
  | 'continue'
  | 'dialogue'
  | 'describe'
  | 'custom'

export const aiActionLabels: Record<AIAction, string> = {
  polish: '润色',
  expand: '扩写',
  rewrite: '改写',
  continue: '续写',
  dialogue: '加对话',
  describe: '加描写',
  custom: '自定义',
}
