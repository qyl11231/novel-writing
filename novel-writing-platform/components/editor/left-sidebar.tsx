'use client'

import { useEditorStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Input } from '@/components/ui/input'
import {
  FileText,
  Plus,
  Trash2,
  ChevronRight,
  Search,
  FolderOpen,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useState } from 'react'

type TabType = 'novels' | 'chapters'

export default function LeftSidebar() {
  const [activeTab, setActiveTab] = useState<TabType>('chapters')
  const [searchQuery, setSearchQuery] = useState('')

  const novels = useEditorStore((s) => s.novels)
  const chapters = useEditorStore((s) => s.chapters)
  const currentNovel = useEditorStore((s) => s.currentNovel)
  const currentChapter = useEditorStore((s) => s.currentChapter)
  const leftSidebarOpen = useEditorStore((s) => s.leftSidebarOpen)
  const loadNovel = useEditorStore((s) => s.loadNovel)
  const loadChapter = useEditorStore((s) => s.loadChapter)
  const createNovel = useEditorStore((s) => s.createNovel)
  const createChapter = useEditorStore((s) => s.createChapter)
  const deleteChapter = useEditorStore((s) => s.deleteChapter)

  if (!leftSidebarOpen) return null

  const filteredNovels = novels.filter((n) =>
    n.title.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const filteredChapters = chapters.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleCreateNovel = async () => {
    const title = window.prompt('小说名称')
    const trimmedTitle = title?.trim()
    if (!trimmedTitle) return

    const novel = await createNovel(trimmedTitle)
    await loadNovel(novel.id)
  }

  const handleCreateChapter = async () => {
    if (currentNovel) {
      await createChapter(currentNovel.id)
    }
  }

  return (
    <aside className="w-64 border-r border-border bg-sidebar flex flex-col shrink-0">
      {/* 标签切换 */}
      <div className="flex border-b border-sidebar-border">
        <button
          className={cn(
            'flex-1 py-2.5 text-sm font-medium transition-colors',
            activeTab === 'chapters'
              ? 'text-sidebar-foreground border-b-2 border-primary'
              : 'text-sidebar-foreground/60 hover:text-sidebar-foreground'
          )}
          onClick={() => setActiveTab('chapters')}
        >
          <FileText className="h-4 w-4 inline-block mr-1.5" />
          章节
        </button>
        <button
          className={cn(
            'flex-1 py-2.5 text-sm font-medium transition-colors',
            activeTab === 'novels'
              ? 'text-sidebar-foreground border-b-2 border-primary'
              : 'text-sidebar-foreground/60 hover:text-sidebar-foreground'
          )}
          onClick={() => setActiveTab('novels')}
        >
          <FolderOpen className="h-4 w-4 inline-block mr-1.5" />
          书架
        </button>
      </div>

      {/* 搜索框 */}
      <div className="p-2 border-b border-sidebar-border">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="搜索..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-8 bg-sidebar-accent border-sidebar-border text-sm"
          />
        </div>
      </div>

      {/* 内容区域 */}
      <ScrollArea className="flex-1">
        {activeTab === 'chapters' ? (
          <div className="p-2">
            {currentNovel ? (
              <>
                <div className="mb-2 px-2 text-xs text-muted-foreground font-medium uppercase tracking-wide">
                  {currentNovel.title}
                </div>
                {filteredChapters.map((chapter) => (
                  <div
                    key={chapter.id}
                    className={cn(
                      'flex items-center gap-2 px-2 py-2 rounded-md text-sm transition-colors group',
                      currentChapter?.id === chapter.id
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                        : 'hover:bg-sidebar-accent/50 text-sidebar-foreground/80'
                    )}
                  >
                    <ChevronRight className="h-3 w-3 text-muted-foreground shrink-0" />
                    <button
                      onClick={() => loadChapter(chapter.id)}
                      className="truncate flex-1 text-left hover:opacity-80"
                    >
                      {chapter.title}
                    </button>
                    <span className="text-xs text-muted-foreground font-mono">
                      {chapter.wordCount}
                    </span>
                    <button
                      className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-destructive/20 rounded"
                      onClick={() => deleteChapter(chapter.id)}
                      title="删除章节"
                    >
                      <Trash2 className="h-3 w-3 text-destructive" />
                    </button>
                  </div>
                ))}
              </>
            ) : (
              <div className="text-center py-8 text-muted-foreground text-sm">
                请先从书架选择作品
              </div>
            )}
          </div>
        ) : (
          <div className="p-2">
            {filteredNovels.map((novel) => (
              <button
                key={novel.id}
                className={cn(
                  'w-full flex flex-col gap-1 px-3 py-2.5 rounded-md text-left transition-colors',
                  currentNovel?.id === novel.id
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                    : 'hover:bg-sidebar-accent/50 text-sidebar-foreground/80'
                )}
                onClick={() => loadNovel(novel.id)}
              >
                <span className="font-medium text-sm truncate">{novel.title}</span>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>{novel.chapterCount ?? novel.chapters.length} 章</span>
                  <span>·</span>
                  <span>{novel.totalWords.toLocaleString()} 字</span>
                </div>
              </button>
            ))}
            {filteredNovels.length === 0 && (
              <div className="text-center py-8 text-muted-foreground text-sm">
                暂无作品
              </div>
            )}
          </div>
        )}
      </ScrollArea>

      {/* 底部操作按钮 */}
      <div className="p-2 border-t border-sidebar-border">
        {activeTab === 'chapters' && currentNovel ? (
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={handleCreateChapter}
          >
            <Plus className="h-4 w-4 mr-1.5" />
            新建章节
          </Button>
        ) : (
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={handleCreateNovel}
          >
            <Plus className="h-4 w-4 mr-1.5" />
            新建作品
          </Button>
        )}
      </div>
    </aside>
  )
}
