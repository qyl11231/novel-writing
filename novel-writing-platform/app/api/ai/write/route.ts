import { streamText } from 'ai'

export const maxDuration = 60

interface WriteRequest {
  systemPrompt: string
  userPrompt: string
  model?: string
}

export async function POST(req: Request) {
  try {
    const { systemPrompt, userPrompt, model }: WriteRequest = await req.json()

    if (!userPrompt) {
      return Response.json({ error: 'userPrompt 不能为空' }, { status: 400 })
    }

    const result = streamText({
      model: model || 'openai/gpt-5-mini',
      system: systemPrompt || '你是一位资深小说创作助理。',
      prompt: userPrompt,
      temperature: 0.85,
    })

    return result.toTextStreamResponse()
  } catch (error) {
    console.error('[v0] AI write error:', error)
    return Response.json(
      { error: error instanceof Error ? error.message : 'AI 生成失败' },
      { status: 500 }
    )
  }
}
