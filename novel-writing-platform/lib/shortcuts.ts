'use client'

import { useEffect } from 'react'
import type { Character, Outline, Timeline, WorldSetting } from './references-db'

export const SHORTCUTS = {
  // 左侧边栏
  TOGGLE_LEFT_SIDEBAR: 'cmd+shift+l',
  SHOW_CHAPTERS: 'cmd+shift+e',
  SHOW_WIKI: 'cmd+shift+w',

  // 右侧面板
  TOGGLE_RIGHT_PANEL: 'cmd+k',
  SHOW_REFERENCE: 'cmd+shift+r', // 快速显示所有参考资料
  SHOW_AI_TOOLS: 'cmd+shift+a',

  // 编辑器
  QUICK_AI: 'cmd+shift+p',
  AI_HISTORY: 'cmd+shift+h',

  // 参考资料快捷键
  QUICK_CHARACTER: 'cmd+alt+c',
  QUICK_WORLDSETTING: 'cmd+alt+w',
  QUICK_OUTLINE: 'cmd+alt+o',
  QUICK_TIMELINE: 'cmd+alt+t',
}

export interface ShortcutHandler {
  key: string
  handler: () => void
  description: string
}

export function useShortcuts(handlers: Record<string, () => void>) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 构建快捷键字符串
      const parts: string[] = []
      if (e.metaKey || e.ctrlKey) parts.push('cmd')
      if (e.altKey) parts.push('alt')
      if (e.shiftKey) parts.push('shift')
      
      // 添加按键字符
      const key = e.key.toLowerCase()
      if (key !== 'meta' && key !== 'control' && key !== 'alt' && key !== 'shift') {
        parts.push(key)
      }

      const shortcut = parts.join('+')

      // 查找对应的处理函数
      for (const [name, handler] of Object.entries(handlers)) {
        const shortcutKey = SHORTCUTS[name as keyof typeof SHORTCUTS]
        if (shortcutKey === shortcut) {
          e.preventDefault()
          handler()
          break
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handlers])
}

// 快捷键提示
export function getShortcutLabel(shortcutKey: string): string {
  return shortcutKey
    .split('+')
    .map((part) => {
      if (part === 'cmd') return '⌘'
      if (part === 'alt') return '⌥'
      if (part === 'shift') return '⇧'
      return part.toUpperCase()
    })
    .join('')
}

// 获取所有参考资料的上下文字符串（用于AI提示词）
export interface ReferenceContext {
  characters: string
  worldSettings: string
  outlines: string
  timelines: string
}

export function buildReferenceContext(
  characters: Character[] = [],
  worldSettings: WorldSetting[] = [],
  outlines: Outline[] = [],
  timelines: Timeline[] = []
): string {
  const parts: string[] = []

  if (characters.length > 0) {
    parts.push('## 人物设定\n')
    characters.forEach((char) => {
      parts.push(`- **${char.name}**(${char.chineseName || char.name})`)
      parts.push(`  性格: ${char.personality.join(', ')}`)
      parts.push(`  背景: ${char.background}\n`)
    })
  }

  if (worldSettings.length > 0) {
    parts.push('## 世界设定\n')
    worldSettings.forEach((setting) => {
      parts.push(`- **${setting.name}** (${setting.type})`)
      parts.push(`  ${setting.description}\n`)
    })
  }

  if (outlines.length > 0) {
    parts.push('## 故事大纲\n')
    outlines.forEach((outline) => {
      parts.push(`- **${outline.title}**`)
      parts.push(`  ${outline.summary}\n`)
    })
  }

  if (timelines.length > 0) {
    parts.push('## 时间线\n')
    timelines.forEach((timeline) => {
      parts.push(`- **${timeline.title}**`)
      timeline.events.forEach((event) => {
        parts.push(`  ${event.date}: ${event.event}`)
      })
      parts.push('')
    })
  }

  return parts.join('\n')
}
