'use client'

import { useEffect, useState, useCallback } from 'react'
import { useEditorStore } from '@/lib/store'
import dynamic from 'next/dynamic'
import StatusBar from './status-bar'
import LeftSidebar from './left-sidebar'
import ReferenceLibrary from './reference-library'
import AIAnalysisPanel from './ai-analysis-panel'
import NovelMetaSpace from './novel-meta-space'
import ProjectCollection from './project-collection'
import { Button } from '@/components/ui/button'
import { PanelRight } from 'lucide-react'

// 动态加载编辑器
const NovelEditor = dynamic(() => import('./novel-editor'), {
  ssr: false,
  loading: () => (
    <div className="flex-1 flex items-center justify-center text-muted-foreground">
      加载编辑器...
    </div>
  ),
})

export default function SplitWorkspace() {
  const [wordCount, setWordCount] = useState(0)
  const [isInitialized, setIsInitialized] = useState(false)
  const [referenceOpen, setReferenceOpen] = useState(true) // 默认打开参考资料
  const [splitRatio, setSplitRatio] = useState(60) // 编辑器占60%
  const [analysisOpen, setAnalysisOpen] = useState(false)
  const [novelName, setNovelName] = useState('')
  const [isCreatingNovel, setIsCreatingNovel] = useState(false)

  const currentNovel = useEditorStore((s) => s.currentNovel)
  const currentChapter = useEditorStore((s) => s.currentChapter)
  const chapters = useEditorStore((s) => s.chapters)
  const loadNovels = useEditorStore((s) => s.loadNovels)
  const loadSettings = useEditorStore((s) => s.loadSettings)
  const createNovel = useEditorStore((s) => s.createNovel)
  const createChapter = useEditorStore((s) => s.createChapter)
  const loadNovel = useEditorStore((s) => s.loadNovel)
  const novels = useEditorStore((s) => s.novels)
  const setLeftSidebarOpen = useEditorStore((s) => s.setLeftSidebarOpen)

  // 初始化
  useEffect(() => {
    const init = async () => {
      try {
        await Promise.race([
          Promise.all([loadSettings(), loadNovels()]),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('初始化超时')), 5000)
          ),
        ])
        setIsInitialized(true)
      } catch (error) {
        console.error('[v0] Initialization error:', error)
        // 即使出错也继续，允许创建新作品
        setIsInitialized(true)
      }
    }
    init()
  }, [loadNovels, loadSettings])

  // 键盘快捷键
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        return
      }

      // Cmd/Ctrl + Shift + L 切换左侧栏
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'l') {
        e.preventDefault()
        useEditorStore.getState().setLeftSidebarOpen(
          !useEditorStore.getState().leftSidebarOpen
        )
      }
      // Cmd/Ctrl + Shift + R 切换参考资料面板
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'r') {
        e.preventDefault()
        setReferenceOpen(prev => !prev)
      }
      // Cmd/Ctrl + \ 切换参考资料面板（备选快捷键）
      if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
        e.preventDefault()
        setReferenceOpen(prev => !prev)
      }
      // Cmd/Ctrl + E 触发 AI 章节分析
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key === 'e') {
        e.preventDefault()
        setAnalysisOpen(prev => !prev)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const handleWordCountChange = useCallback((count: number) => {
    setWordCount(count)
  }, [])

  const handleCreateNovel = async () => {
    const title = novelName.trim()
    if (!title) return

    setIsCreatingNovel(true)
    try {
      await createNovel(title)
      setNovelName('')
    } finally {
      setIsCreatingNovel(false)
    }
  }

  const handleOpenNovel = async (novelId: string) => {
    await loadNovel(novelId)
    setLeftSidebarOpen(true)
  }

  const handleCreateFirstChapter = async () => {
    if (!currentNovel) return
    await createChapter(currentNovel.id, '第一章')
  }

  // 只等本地初始化完成，不依赖 store 的 isLoading
  if (!isInitialized) {
    return (
      <div className="h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">加载中...</p>
        </div>
      </div>
    )
  }

  // 作品集：首页先选择项目，再进入单个小说的元空间。
  if (!currentNovel) {
    return (
      <ProjectCollection
        novels={novels}
        novelName={novelName}
        isCreatingNovel={isCreatingNovel}
        onNovelNameChange={setNovelName}
        onCreateNovel={handleCreateNovel}
        onOpenNovel={handleOpenNovel}
      />
    )
  }

  return (
    <div className="h-screen bg-background flex flex-col overflow-hidden">
      {/* 顶部状态栏 */}
      <StatusBar 
        wordCount={wordCount} 
        onReferenceClick={() => setReferenceOpen(prev => !prev)}
        referenceOpen={referenceOpen}
        onAnalysisClick={() => setAnalysisOpen(prev => !prev)}
        analysisOpen={analysisOpen}
      />

      {/* 主内容区 - 分屏布局 */}
      <div className="flex-1 flex overflow-hidden">
        {/* 左侧边栏 - 章节管理 */}
        <LeftSidebar />

        {/* 编辑器区域 */}
        <main 
          className="overflow-auto bg-background transition-all duration-300"
          style={{ 
            width: referenceOpen ? `${splitRatio}%` : '100%',
            minWidth: '400px'
          }}
        >
          {currentChapter ? (
            <NovelEditor
              key={currentChapter.id}
              chapterId={currentChapter.id}
              initialContent={currentChapter.content}
              onWordCountChange={handleWordCountChange}
            />
          ) : currentNovel ? (
            <NovelMetaSpace
              novel={currentNovel}
              chapters={chapters}
              onCreateFirstChapter={handleCreateFirstChapter}
              onOpenReferences={() => setReferenceOpen(true)}
            />
          ) : (
            <div className="h-full flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <p className="mb-4">请从书架选择一部小说</p>
                <Button
                  variant="outline"
                  onClick={() => setLeftSidebarOpen(true)}
                >
                  打开侧边栏
                </Button>
              </div>
            </div>
          )}
        </main>

        {/* 分割线 - 可拖拽调整 */}
        {referenceOpen && (
          <div 
            className="w-1 bg-border hover:bg-primary/50 cursor-col-resize transition-colors flex-shrink-0"
            onMouseDown={(e) => {
              e.preventDefault()
              const startX = e.clientX
              const startRatio = splitRatio
              
              const onMouseMove = (moveEvent: MouseEvent) => {
                const delta = moveEvent.clientX - startX
                const containerWidth = window.innerWidth
                const newRatio = startRatio + (delta / containerWidth) * 100
                setSplitRatio(Math.min(Math.max(30, newRatio), 80))
              }
              
              const onMouseUp = () => {
                document.removeEventListener('mousemove', onMouseMove)
                document.removeEventListener('mouseup', onMouseUp)
              }
              
              document.addEventListener('mousemove', onMouseMove)
              document.addEventListener('mouseup', onMouseUp)
            }}
          />
        )}

        {/* 参考资料库 */}
        {referenceOpen && (
          <aside 
            className="bg-card border-l border-border overflow-hidden flex flex-col"
            style={{ width: `${100 - splitRatio}%`, minWidth: '320px' }}
          >
            <ReferenceLibrary />
          </aside>
        )}

        {/* 参考资料收起时的展开按钮 */}
        {!referenceOpen && (
          <button
            onClick={() => setReferenceOpen(true)}
            className="absolute right-0 top-1/2 -translate-y-1/2 bg-card border border-border rounded-l-lg p-2 hover:bg-accent transition-colors"
            title="展开参考资料 (⌘⇧R)"
          >
            <PanelRight className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* AI 章节分析面板 */}
      <AIAnalysisPanel
        open={analysisOpen}
        onClose={() => setAnalysisOpen(false)}
      />
    </div>
  )
}
