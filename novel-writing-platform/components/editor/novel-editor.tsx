'use client'

import { LexicalComposer } from '@lexical/react/LexicalComposer'
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin'
import { ContentEditable } from '@lexical/react/LexicalContentEditable'
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin'
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin'
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary'
import { HeadingNode, QuoteNode } from '@lexical/rich-text'
import { ListNode, ListItemNode } from '@lexical/list'
import { ListPlugin } from '@lexical/react/LexicalListPlugin'
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext'
import { $getRoot, EditorState } from 'lexical'
import { useEffect, useCallback, useRef } from 'react'
import { useEditorStore } from '@/lib/store'
import AISelectionToolbar from './ai-selection-toolbar'

// 编辑器主题样式
const theme = {
  paragraph: 'mb-4 leading-relaxed',
  heading: {
    h1: 'text-3xl font-bold mb-6 mt-8',
    h2: 'text-2xl font-bold mb-4 mt-6',
    h3: 'text-xl font-semibold mb-3 mt-4',
  },
  list: {
    ul: 'list-disc ml-6 mb-4',
    ol: 'list-decimal ml-6 mb-4',
    listitem: 'mb-1',
  },
  quote: 'border-l-4 border-muted-foreground/30 pl-4 italic text-muted-foreground my-4',
  text: {
    bold: 'font-bold',
    italic: 'italic',
    underline: 'underline',
    strikethrough: 'line-through',
  },
}

// 初始配置
function getInitialConfig(initialContent?: string) {
  return {
    namespace: 'NovelEditor',
    theme,
    onError: (error: Error) => {
      console.error('[v0] Lexical error:', error)
    },
    nodes: [HeadingNode, QuoteNode, ListNode, ListItemNode],
    editorState: initialContent || undefined,
  }
}

// 自动保存插件
function AutoSavePlugin() {
  const saveContent = useEditorStore((s) => s.saveContent)
  const autoSaveInterval = useEditorStore((s) => s.settings.autoSaveInterval)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  const handleChange = useCallback(
    (editorState: EditorState) => {
      // 清除之前的定时器
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }

      // 设置新的延迟保存
      timeoutRef.current = setTimeout(() => {
        let plainText = ''
        editorState.read(() => {
          plainText = $getRoot().getTextContent()
        })
        const json = JSON.stringify(editorState.toJSON())
        void saveContent({ contentJson: json, plainText })
      }, autoSaveInterval)
    },
    [saveContent, autoSaveInterval]
  )

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  return <OnChangePlugin onChange={handleChange} />
}

// 内容加载插件
function LoadContentPlugin({ content, chapterId }: { content: string | null; chapterId: string }) {
  const [editor] = useLexicalComposerContext()
  const lastChapterIdRef = useRef<string | null>(null)

  useEffect(() => {
    // 检测章节是否变化
    if (chapterId !== lastChapterIdRef.current) {
      lastChapterIdRef.current = chapterId
      
      if (content) {
        try {
          const parsed = JSON.parse(content)
          editor.setEditorState(editor.parseEditorState(parsed))
        } catch (e) {
          // 如果解析失败，清空编辑器
          editor.update(() => {
            const root = $getRoot()
            root.clear()
          })
        }
      } else {
        // 空内容，清空编辑器
        editor.update(() => {
          const root = $getRoot()
          root.clear()
        })
      }
    }
  }, [editor, content, chapterId])

  return null
}

// 字数统计插件
function WordCountPlugin({ onWordCountChange }: { onWordCountChange: (count: number) => void }) {
  const [editor] = useLexicalComposerContext()

  useEffect(() => {
    return editor.registerUpdateListener(({ editorState }) => {
      editorState.read(() => {
        const root = $getRoot()
        const text = root.getTextContent()
        // 中文按字符计算
        const count = text.replace(/\s/g, '').length
        onWordCountChange(count)
      })
    })
  }, [editor, onWordCountChange])

  return null
}

interface NovelEditorProps {
  initialContent?: string | null
  chapterId: string
  onWordCountChange?: (count: number) => void
}

export default function NovelEditor({ initialContent, chapterId, onWordCountChange }: NovelEditorProps) {
  const settings = useEditorStore((s) => s.settings)

  return (
    <LexicalComposer initialConfig={getInitialConfig()}>
      <div className="relative h-full w-full">
        <RichTextPlugin
          contentEditable={
            <ContentEditable
              className="outline-none min-h-full px-4 py-8 md:px-16 lg:px-32 text-foreground"
              style={{
                fontFamily: settings.editorFont,
                fontSize: `${settings.editorFontSize}px`,
                lineHeight: 1.8,
              }}
            />
          }
          placeholder={
            <div
              className="absolute top-8 left-4 md:left-16 lg:left-32 text-muted-foreground/50 pointer-events-none select-none"
              style={{
                fontFamily: settings.editorFont,
                fontSize: `${settings.editorFontSize}px`,
              }}
            >
              开始创作你的故事...
            </div>
          }
          ErrorBoundary={LexicalErrorBoundary}
        />
        <HistoryPlugin />
        <ListPlugin />
        <AutoSavePlugin />
        <LoadContentPlugin content={initialContent || null} chapterId={chapterId} />
        {onWordCountChange && <WordCountPlugin onWordCountChange={onWordCountChange} />}
        <AISelectionToolbar />
      </div>
    </LexicalComposer>
  )
}
