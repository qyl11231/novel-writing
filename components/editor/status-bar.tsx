'use client'

import { useEditorStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Menu, Save, Check, Loader2, BookMarked, Brain } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StatusBarProps {
  wordCount: number
  onReferenceClick?: () => void
  referenceOpen?: boolean
  onAnalysisClick?: () => void
  analysisOpen?: boolean
}

export default function StatusBar({
  wordCount,
  onReferenceClick,
  referenceOpen,
  onAnalysisClick,
  analysisOpen,
}: StatusBarProps) {
  const currentNovel = useEditorStore((s) => s.currentNovel)
  const currentChapter = useEditorStore((s) => s.currentChapter)
  const saveStatus = useEditorStore((s) => s.saveStatus)
  const leftSidebarOpen = useEditorStore((s) => s.leftSidebarOpen)
  const setLeftSidebarOpen = useEditorStore((s) => s.setLeftSidebarOpen)

  const stageLabels: Record<string, string> = {
    ideation: '构思',
    outline: '大纲',
    draft: '初稿',
    revision: '修改',
    final: '定稿',
  }

  return (
    <header className="h-12 border-b border-border bg-card/50 backdrop-blur-sm flex items-center justify-between px-3 shrink-0">
      {/* 左侧：菜单按钮和标题 */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            'h-8 w-8',
            leftSidebarOpen && 'bg-accent'
          )}
          onClick={() => setLeftSidebarOpen(!leftSidebarOpen)}
          title="切换侧边栏 (⌘⇧L)"
        >
          <Menu className="h-4 w-4" />
          <span className="sr-only">切换侧边栏</span>
        </Button>

        <div className="flex items-center gap-2 text-sm">
          {currentNovel ? (
            <>
              <span className="font-medium text-foreground truncate max-w-[200px]">
                {currentNovel.title}
              </span>
              {currentChapter && (
                <>
                  <span className="text-muted-foreground">/</span>
                  <span className="text-muted-foreground truncate max-w-[150px]">
                    {currentChapter.title}
                  </span>
                </>
              )}
              {currentNovel.stage && (
                <span className="ml-2 px-2 py-0.5 text-xs rounded bg-primary/10 text-primary">
                  {stageLabels[currentNovel.stage]}
                </span>
              )}
            </>
          ) : (
            <span className="text-muted-foreground">未选择作品</span>
          )}
        </div>
      </div>

      {/* 中间：保存状态 */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        {saveStatus === 'saving' && (
          <>
            <Loader2 className="h-3 w-3 animate-spin" />
            <span>保存中...</span>
          </>
        )}
        {saveStatus === 'saved' && (
          <>
            <Check className="h-3 w-3 text-green-500" />
            <span>已保存</span>
          </>
        )}
        {saveStatus === 'unsaved' && (
          <>
            <Save className="h-3 w-3" />
            <span>未保存</span>
          </>
        )}
      </div>

      {/* 右侧：字数统计和工具按钮 */}
      <div className="flex items-center gap-3">
        <div className="text-sm text-muted-foreground">
          <span className="font-mono">{wordCount.toLocaleString()}</span>
          <span className="ml-1">字</span>
        </div>

        {/* 参考资料按钮 */}
        {onReferenceClick && (
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              'h-8 w-8',
              referenceOpen && 'bg-accent'
            )}
            onClick={onReferenceClick}
            title="切换参考资料 (⌘⇧R)"
          >
            <BookMarked className="h-4 w-4" />
            <span className="sr-only">参考资料</span>
          </Button>
        )}

        {/* AI 章节分析按钮 */}
        {onAnalysisClick && (
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              'h-8 w-8 relative',
              analysisOpen && 'bg-accent'
            )}
            onClick={onAnalysisClick}
            title="AI 分析当前章节 (⌘E)"
          >
            <Brain className="h-4 w-4" />
            <span className="sr-only">AI 分析</span>
          </Button>
        )}
      </div>
    </header>
  )
}
