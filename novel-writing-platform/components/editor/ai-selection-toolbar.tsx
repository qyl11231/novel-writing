'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext'
import {
  $getSelection,
  $isRangeSelection,
  $createTextNode,
  COMMAND_PRIORITY_LOW,
  SELECTION_CHANGE_COMMAND,
  type LexicalEditor,
} from 'lexical'
import { createPortal } from 'react-dom'
import {
  Sparkles,
  Wand2,
  Expand,
  RefreshCw,
  MessageCircle,
  Trees,
  UserPlus,
  Globe,
  X,
  Check,
  RotateCcw,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useAIWrite } from '@/lib/use-ai'
import { useEditorStore } from '@/lib/store'
import { charactersDB, worldSettingsDB } from '@/lib/references-db'
import type { AIAction } from '@/lib/ai-context'
import { v4 as uuidv4 } from 'uuid'
import { toast } from 'sonner'

interface ToolbarPosition {
  top: number
  left: number
}

interface QuickAction {
  id: AIAction | 'extract-character' | 'extract-setting'
  label: string
  icon: React.ReactNode
  group: 'edit' | 'extract'
}

const QUICK_ACTIONS: QuickAction[] = [
  { id: 'polish', label: '润色', icon: <Wand2 className="h-3.5 w-3.5" />, group: 'edit' },
  { id: 'expand', label: '扩写', icon: <Expand className="h-3.5 w-3.5" />, group: 'edit' },
  { id: 'rewrite', label: '改写', icon: <RefreshCw className="h-3.5 w-3.5" />, group: 'edit' },
  { id: 'dialogue', label: '加对话', icon: <MessageCircle className="h-3.5 w-3.5" />, group: 'edit' },
  { id: 'describe', label: '加描写', icon: <Trees className="h-3.5 w-3.5" />, group: 'edit' },
  { id: 'extract-character', label: '存为人物', icon: <UserPlus className="h-3.5 w-3.5" />, group: 'extract' },
  { id: 'extract-setting', label: '存为设定', icon: <Globe className="h-3.5 w-3.5" />, group: 'extract' },
]

export default function AISelectionToolbar() {
  const [editor] = useLexicalComposerContext()
  const [position, setPosition] = useState<ToolbarPosition | null>(null)
  const [selectedText, setSelectedText] = useState('')
  const [resultPanel, setResultPanel] = useState<{
    action: AIAction
    originalText: string
  } | null>(null)
  const toolbarRef = useRef<HTMLDivElement>(null)

  const currentNovel = useEditorStore((s) => s.currentNovel)

  const updateToolbarPosition = useCallback(() => {
    editor.getEditorState().read(() => {
      const selection = $getSelection()
      if (!$isRangeSelection(selection) || selection.isCollapsed()) {
        setPosition(null)
        setSelectedText('')
        return
      }

      const text = selection.getTextContent().trim()
      if (text.length < 2) {
        setPosition(null)
        setSelectedText('')
        return
      }

      const nativeSelection = window.getSelection()
      if (!nativeSelection || nativeSelection.rangeCount === 0) {
        setPosition(null)
        return
      }

      const range = nativeSelection.getRangeAt(0)
      const rect = range.getBoundingClientRect()

      if (rect.width === 0 && rect.height === 0) {
        setPosition(null)
        return
      }

      setSelectedText(text)
      setPosition({
        top: rect.top + window.scrollY - 8,
        left: rect.left + window.scrollX + rect.width / 2,
      })
    })
  }, [editor])

  useEffect(() => {
    return editor.registerCommand(
      SELECTION_CHANGE_COMMAND,
      () => {
        updateToolbarPosition()
        return false
      },
      COMMAND_PRIORITY_LOW
    )
  }, [editor, updateToolbarPosition])

  // 监听点击外部关闭
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (resultPanel) return // 结果面板打开时不关闭
      if (
        toolbarRef.current &&
        !toolbarRef.current.contains(e.target as Node)
      ) {
        // 不要立即关闭，让用户能继续选择
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [resultPanel])

  const handleAction = async (actionId: QuickAction['id']) => {
    if (actionId === 'extract-character') {
      await handleExtractCharacter(selectedText)
      setPosition(null)
      return
    }
    if (actionId === 'extract-setting') {
      await handleExtractSetting(selectedText)
      setPosition(null)
      return
    }
    // AI 编辑类操作：打开结果面板
    setResultPanel({ action: actionId, originalText: selectedText })
    setPosition(null)
  }

  const handleExtractCharacter = async (text: string) => {
    if (!currentNovel) {
      toast.error('请先创建作品')
      return
    }
    // 简单提取：把选中文字作为人物名/描述
    const lines = text.split(/[\n。]/).filter(Boolean)
    const name = lines[0]?.slice(0, 20) || '未命名人物'
    await charactersDB.save({
      id: uuidv4(),
      novelId: currentNovel.id,
      name,
      personality: [],
      background: text,
      keyInfo: {},
      relationships: [],
      createdAt: Date.now(),
    })
    toast.success(`已添加人物：${name}`, {
      description: '可在右侧参考资料中编辑详情',
    })
  }

  const handleExtractSetting = async (text: string) => {
    if (!currentNovel) {
      toast.error('请先创建作品')
      return
    }
    const lines = text.split(/[\n。]/).filter(Boolean)
    const name = lines[0]?.slice(0, 20) || '未命名设定'
    await worldSettingsDB.save({
      id: uuidv4(),
      novelId: currentNovel.id,
      type: 'other',
      name,
      description: text,
      relatedChapters: [],
      createdAt: Date.now(),
    })
    toast.success(`已添加设定：${name}`, {
      description: '可在右侧参考资料中编辑详情',
    })
  }

  const replaceSelection = (newText: string) => {
    editor.update(() => {
      const selection = $getSelection()
      if ($isRangeSelection(selection)) {
        selection.insertNodes([$createTextNode(newText)])
      }
    })
  }

  const insertAfterSelection = (newText: string) => {
    editor.update(() => {
      const selection = $getSelection()
      if ($isRangeSelection(selection)) {
        // 先折叠到末尾，再插入
        selection.insertText('\n' + newText)
      }
    })
  }

  return (
    <>
      {position &&
        createPortal(
          <div
            ref={toolbarRef}
            className="fixed z-50 -translate-x-1/2 -translate-y-full"
            style={{ top: position.top, left: position.left }}
            onMouseDown={(e) => e.preventDefault()}
          >
            <div className="bg-popover border border-border rounded-lg shadow-lg p-1 flex items-center gap-0.5">
              <div className="flex items-center gap-1 pl-2 pr-1.5 text-xs text-muted-foreground border-r border-border mr-1">
                <Sparkles className="h-3 w-3 text-primary" />
                <span>AI</span>
              </div>
              {QUICK_ACTIONS.filter((a) => a.group === 'edit').map((action) => (
                <button
                  key={action.id}
                  onClick={() => handleAction(action.id)}
                  className="flex items-center gap-1 px-2 py-1.5 rounded text-xs hover:bg-accent transition-colors"
                >
                  {action.icon}
                  <span>{action.label}</span>
                </button>
              ))}
              <div className="w-px h-5 bg-border mx-0.5" />
              {QUICK_ACTIONS.filter((a) => a.group === 'extract').map((action) => (
                <button
                  key={action.id}
                  onClick={() => handleAction(action.id)}
                  className="flex items-center gap-1 px-2 py-1.5 rounded text-xs hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
                >
                  {action.icon}
                  <span>{action.label}</span>
                </button>
              ))}
            </div>
            <div className="w-2 h-2 bg-popover border-r border-b border-border rotate-45 absolute -bottom-1 left-1/2 -translate-x-1/2" />
          </div>,
          document.body
        )}

      {resultPanel && (
        <AIResultPanel
          action={resultPanel.action}
          originalText={resultPanel.originalText}
          onReplace={(text) => {
            replaceSelection(text)
            setResultPanel(null)
            toast.success('已替换原文')
          }}
          onInsert={(text) => {
            insertAfterSelection(text)
            setResultPanel(null)
            toast.success('已插入')
          }}
          onClose={() => setResultPanel(null)}
        />
      )}
    </>
  )
}

interface AIResultPanelProps {
  action: AIAction
  originalText: string
  onReplace: (text: string) => void
  onInsert: (text: string) => void
  onClose: () => void
}

function AIResultPanel({
  action,
  originalText,
  onReplace,
  onInsert,
  onClose,
}: AIResultPanelProps) {
  const { stream, stop, isStreaming, output, error } = useAIWrite()
  const [hasRun, setHasRun] = useState(false)

  const run = useCallback(() => {
    setHasRun(true)
    stream({ action, selectedText: originalText })
  }, [action, originalText, stream])

  useEffect(() => {
    run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const actionLabels: Record<AIAction, string> = {
    polish: '润色',
    expand: '扩写',
    rewrite: '改写',
    continue: '续写',
    dialogue: '加对话',
    describe: '加描写',
    custom: '自定义',
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm p-4">
      <div className="bg-card border border-border rounded-lg shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col">
        {/* 头部 */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="font-medium text-sm">AI {actionLabels[action]}</span>
            {isStreaming && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Loader2 className="h-3 w-3 animate-spin" />
                生成中
              </span>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => {
              stop()
              onClose()
            }}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* 内容区 */}
        <div className="flex-1 overflow-auto p-4 space-y-4">
          <div>
            <div className="text-xs text-muted-foreground mb-1.5">原文</div>
            <div className="text-sm p-3 bg-muted/50 rounded border border-border max-h-32 overflow-auto whitespace-pre-wrap">
              {originalText}
            </div>
          </div>

          <div>
            <div className="text-xs text-muted-foreground mb-1.5 flex items-center gap-1">
              <Sparkles className="h-3 w-3" />
              AI 输出
            </div>
            <div
              className={cn(
                'text-sm p-3 rounded border min-h-[120px] whitespace-pre-wrap',
                error
                  ? 'bg-destructive/10 border-destructive/30 text-destructive'
                  : 'bg-background border-border'
              )}
            >
              {error ? (
                error
              ) : output ? (
                <>
                  {output}
                  {isStreaming && <span className="animate-pulse">▍</span>}
                </>
              ) : (
                <span className="text-muted-foreground">等待生成...</span>
              )}
            </div>
          </div>
        </div>

        {/* 底部操作栏 */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-border gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={run}
            disabled={isStreaming}
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
            重新生成
          </Button>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onInsert(output)}
              disabled={isStreaming || !output || !!error}
            >
              插入下方
            </Button>
            <Button
              size="sm"
              onClick={() => onReplace(output)}
              disabled={isStreaming || !output || !!error}
            >
              <Check className="h-3.5 w-3.5 mr-1.5" />
              替换原文
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
