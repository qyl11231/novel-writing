'use client'

import { useState, useRef, useCallback } from 'react'
import { useEditorStore } from './store'
import {
  loadFullContext,
  filterRelevantContext,
  buildSystemPrompt,
  buildActionPrompt,
  type AIAction,
} from './ai-context'

interface UseAIWriteOptions {
  onChunk?: (delta: string, full: string) => void
  onComplete?: (text: string) => void
  onError?: (error: Error) => void
}

/**
 * 流式 AI 写作 hook，自动注入小说参考资料作为上下文
 */
export function useAIWrite(options: UseAIWriteOptions = {}) {
  const [isStreaming, setIsStreaming] = useState(false)
  const [output, setOutput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const currentNovel = useEditorStore((s) => s.currentNovel)
  const currentChapter = useEditorStore((s) => s.currentChapter)

  const stream = useCallback(
    async (params: {
      action: AIAction
      selectedText: string
      customInstruction?: string
    }) => {
      // 中止之前未完成的请求
      if (abortRef.current) {
        abortRef.current.abort()
      }
      const controller = new AbortController()
      abortRef.current = controller

      setIsStreaming(true)
      setError(null)
      setOutput('')

      try {
        // 构建上下文
        const fullContext = await loadFullContext(currentNovel, currentChapter)
        const relevant = filterRelevantContext(fullContext, params.selectedText)
        const systemPrompt = buildSystemPrompt(relevant)
        const userPrompt = buildActionPrompt(
          params.action,
          params.selectedText,
          params.customInstruction
        )

        const response = await fetch('/api/ai/write', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ systemPrompt, userPrompt }),
          signal: controller.signal,
        })

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}))
          throw new Error(errData.error || `请求失败 (${response.status})`)
        }

        if (!response.body) {
          throw new Error('无响应数据')
        }

        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        let full = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          const chunk = decoder.decode(value, { stream: true })
          full += chunk
          setOutput(full)
          options.onChunk?.(chunk, full)
        }

        setIsStreaming(false)
        options.onComplete?.(full)
        return full
      } catch (e) {
        if (e instanceof Error && e.name === 'AbortError') {
          setIsStreaming(false)
          return null
        }
        const err = e instanceof Error ? e : new Error('AI 生成失败')
        setError(err.message)
        setIsStreaming(false)
        options.onError?.(err)
        return null
      }
    },
    [currentNovel, currentChapter, options]
  )

  const stop = useCallback(() => {
    abortRef.current?.abort()
    setIsStreaming(false)
  }, [])

  const reset = useCallback(() => {
    setOutput('')
    setError(null)
  }, [])

  return { stream, stop, reset, isStreaming, output, error }
}

interface ExtractedData {
  characters: Array<{
    name: string
    personality: string[]
    background: string
    appearance: string | null
  }>
  worldSettings: Array<{
    name: string
    type: 'magic' | 'technology' | 'politics' | 'culture' | 'geography' | 'other'
    description: string
  }>
  events: Array<{ time: string; event: string }>
  conflicts: Array<{
    type: 'character' | 'setting' | 'timeline'
    description: string
  }>
}

/**
 * 实体抽取 hook：从正文中识别新人物、新设定、事件、冲突
 */
export function useAIExtract() {
  const [isExtracting, setIsExtracting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const extract = useCallback(
    async (
      text: string,
      knownCharacters: string[],
      knownSettings: string[]
    ): Promise<ExtractedData | null> => {
      setIsExtracting(true)
      setError(null)

      try {
        const response = await fetch('/api/ai/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, knownCharacters, knownSettings }),
        })

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}))
          throw new Error(errData.error || `请求失败 (${response.status})`)
        }

        const data = (await response.json()) as ExtractedData
        setIsExtracting(false)
        return data
      } catch (e) {
        const err = e instanceof Error ? e : new Error('AI 抽取失败')
        setError(err.message)
        setIsExtracting(false)
        return null
      }
    },
    []
  )

  return { extract, isExtracting, error }
}
