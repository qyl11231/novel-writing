import { generateText, Output } from 'ai'
import { z } from 'zod'

export const maxDuration = 60

const ExtractionSchema = z.object({
  characters: z
    .array(
      z.object({
        name: z.string().describe('人物姓名'),
        personality: z.array(z.string()).describe('性格特征关键词，3-5个'),
        background: z.string().describe('一段简短的背景介绍'),
        appearance: z.string().nullable().describe('外貌描述，如未提及则为空字符串'),
      })
    )
    .describe('文中出现的新人物（不在已知人物列表里的）'),
  worldSettings: z
    .array(
      z.object({
        name: z.string().describe('设定的名称（地点、组织、力量体系等）'),
        type: z
          .enum(['magic', 'technology', 'politics', 'culture', 'geography', 'other'])
          .describe('设定类型'),
        description: z.string().describe('一段简短描述'),
      })
    )
    .describe('文中出现的新世界观设定（不在已知设定列表里的）'),
  events: z
    .array(
      z.object({
        time: z.string().describe('故事内时间，例如"第三日"、"傍晚"'),
        event: z.string().describe('事件简述'),
      })
    )
    .describe('文中发生的重要事件，用于时间线'),
  conflicts: z
    .array(
      z.object({
        type: z.enum(['character', 'setting', 'timeline']).describe('冲突类型'),
        description: z.string().describe('冲突描述'),
      })
    )
    .describe('与已有设定可能存在的冲突，没有则空数组'),
})

interface ExtractRequest {
  text: string
  knownCharacters: string[]
  knownSettings: string[]
  model?: string
}

export async function POST(req: Request) {
  try {
    const { text, knownCharacters, knownSettings, model }: ExtractRequest =
      await req.json()

    if (!text || text.length < 50) {
      return Response.json({
        characters: [],
        worldSettings: [],
        events: [],
        conflicts: [],
      })
    }

    const systemPrompt = `你是一位小说编辑助理，擅长从小说正文中识别人物、世界观设定、时间线事件。

已知人物：${knownCharacters.join('、') || '（无）'}
已知设定：${knownSettings.join('、') || '（无）'}

请仔细分析下面这段小说文本，按要求提取：
1. **新人物**：只识别那些在已知人物列表中不存在的、并且有明确性格/背景描写的角色
2. **新设定**：地点、组织、力量体系、特殊物品等，只提取已知设定列表里没有的
3. **重要事件**：对故事推进有意义的关键事件
4. **冲突**：与已有设定可能矛盾的地方

如果没有新内容，对应数组保持为空。`

    const result = await generateText({
      model: model || 'openai/gpt-5-mini',
      system: systemPrompt,
      prompt: text,
      experimental_output: Output.object({ schema: ExtractionSchema }),
    })

    return Response.json(result.experimental_output)
  } catch (error) {
    console.error('[v0] AI extract error:', error)
    return Response.json(
      {
        error: error instanceof Error ? error.message : 'AI 抽取失败',
        characters: [],
        worldSettings: [],
        events: [],
        conflicts: [],
      },
      { status: 500 }
    )
  }
}
