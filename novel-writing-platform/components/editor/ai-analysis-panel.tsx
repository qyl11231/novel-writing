'use client'

import { useState, useCallback, useEffect } from 'react'
import {
  Sparkles,
  X,
  UserPlus,
  Globe,
  Clock,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'
import { useEditorStore } from '@/lib/store'
import { useAIExtract } from '@/lib/use-ai'
import {
  charactersDB,
  worldSettingsDB,
  timelinesDB,
} from '@/lib/references-db'
import type { Character, WorldSetting, Timeline } from '@/lib/references-db'
import { v4 as uuidv4 } from 'uuid'
import { toast } from 'sonner'

interface AIAnalysisPanelProps {
  open: boolean
  onClose: () => void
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

export default function AIAnalysisPanel({ open, onClose }: AIAnalysisPanelProps) {
  const currentNovel = useEditorStore((s) => s.currentNovel)
  const currentChapter = useEditorStore((s) => s.currentChapter)
  const { extract, isExtracting, error } = useAIExtract()
  const [result, setResult] = useState<ExtractedData | null>(null)
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set())

  // 提取章节正文
  const extractChapterText = useCallback((): string => {
    if (!currentChapter?.content) return ''
    try {
      const parsed = JSON.parse(currentChapter.content)
      const collectText = (node: { children?: unknown[]; text?: string }): string => {
        if (typeof node.text === 'string') return node.text
        if (Array.isArray(node.children)) {
          return node.children.map((c) => collectText(c as { children?: unknown[]; text?: string })).join('')
        }
        return ''
      }
      return collectText(parsed.root) + ''
    } catch {
      return ''
    }
  }, [currentChapter])

  const runAnalysis = useCallback(async () => {
    if (!currentNovel) {
      toast.error('请先创建作品')
      return
    }
    const text = extractChapterText()
    if (text.length < 50) {
      toast.error('章节内容太少，至少需要 50 字才能分析')
      return
    }

    const [knownCharacters, knownSettings] = await Promise.all([
      charactersDB.getByNovelId(currentNovel.id),
      worldSettingsDB.getByNovelId(currentNovel.id),
    ])

    setAddedIds(new Set())
    const data = await extract(
      text,
      knownCharacters.map((c) => c.name),
      knownSettings.map((s) => s.name)
    )
    if (data) {
      setResult(data)
    }
  }, [currentNovel, extract, extractChapterText])

  // 打开时自动触发分析
  useEffect(() => {
    if (open && !result && !isExtracting) {
      runAnalysis()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // 关闭时重置
  useEffect(() => {
    if (!open) {
      setResult(null)
      setAddedIds(new Set())
    }
  }, [open])

  const handleAddCharacter = async (
    c: ExtractedData['characters'][0],
    key: string
  ) => {
    if (!currentNovel) return
    const character: Character = {
      id: uuidv4(),
      novelId: currentNovel.id,
      name: c.name,
      personality: c.personality,
      background: c.background,
      appearance: c.appearance || undefined,
      keyInfo: {},
      relationships: [],
      createdAt: Date.now(),
    }
    await charactersDB.save(character)
    setAddedIds((s) => new Set(s).add(key))
    toast.success(`已添加人物：${c.name}`)
  }

  const handleAddSetting = async (
    s: ExtractedData['worldSettings'][0],
    key: string
  ) => {
    if (!currentNovel) return
    const setting: WorldSetting = {
      id: uuidv4(),
      novelId: currentNovel.id,
      type: s.type,
      name: s.name,
      description: s.description,
      relatedChapters: currentChapter ? [currentChapter.id] : [],
      createdAt: Date.now(),
    }
    await worldSettingsDB.save(setting)
    setAddedIds((s2) => new Set(s2).add(key))
    toast.success(`已添加设定：${s.name}`)
  }

  const handleAddEvent = async (
    e: ExtractedData['events'][0],
    key: string
  ) => {
    if (!currentNovel) return
    // 获取或创建主时间线
    const timelines = await timelinesDB.getByNovelId(currentNovel.id)
    let main = timelines.find((t) => t.title === '主线')
    if (!main) {
      main = {
        id: uuidv4(),
        novelId: currentNovel.id,
        title: '主线',
        events: [],
        createdAt: Date.now(),
      }
    }
    const newEvent = {
      date: e.time,
      event: e.event,
      chapter: currentChapter?.number,
    }
    main = { ...main, events: [...main.events, newEvent] }
    await timelinesDB.save(main as Timeline)
    setAddedIds((s) => new Set(s).add(key))
    toast.success(`已添加事件：${e.event.slice(0, 20)}...`)
  }

  const handleAddAll = async () => {
    if (!result) return
    let count = 0

    for (let i = 0; i < result.characters.length; i++) {
      const key = `char-${i}`
      if (!addedIds.has(key)) {
        await handleAddCharacter(result.characters[i], key)
        count++
      }
    }
    for (let i = 0; i < result.worldSettings.length; i++) {
      const key = `set-${i}`
      if (!addedIds.has(key)) {
        await handleAddSetting(result.worldSettings[i], key)
        count++
      }
    }
    for (let i = 0; i < result.events.length; i++) {
      const key = `evt-${i}`
      if (!addedIds.has(key)) {
        await handleAddEvent(result.events[i], key)
        count++
      }
    }

    if (count > 0) {
      toast.success(`已批量添加 ${count} 项到参考资料库`)
    }
  }

  if (!open) return null

  const totalItems = result
    ? result.characters.length +
      result.worldSettings.length +
      result.events.length
    : 0
  const allAdded = totalItems > 0 && addedIds.size === totalItems

  return (
    <>
      {/* 遮罩 */}
      <div
        className="fixed inset-0 z-40 bg-background/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* 侧滑面板 */}
      <div className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md bg-card border-l border-border shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        {/* 头部 */}
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-md bg-primary/10 flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-primary" />
            </div>
            <div>
              <div className="font-medium text-sm">AI 章节分析</div>
              <div className="text-xs text-muted-foreground">
                {currentChapter ? `第${currentChapter.number}章 · ${currentChapter.title}` : ''}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={runAnalysis}
              disabled={isExtracting}
              title="重新分析"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', isExtracting && 'animate-spin')} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={onClose}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* 内容区 */}
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-4">
            {isExtracting && !result && (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <Loader2 className="h-8 w-8 text-primary animate-spin" />
                <div className="text-sm text-muted-foreground">
                  AI 正在分析章节内容...
                </div>
                <div className="text-xs text-muted-foreground/70">
                  识别新人物、设定、事件与冲突
                </div>
              </div>
            )}

            {error && (
              <div className="p-4 rounded border border-destructive/30 bg-destructive/10 text-sm text-destructive">
                {error}
              </div>
            )}

            {result && totalItems === 0 && (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <CheckCircle2 className="h-8 w-8 text-muted-foreground" />
                <div className="text-sm text-muted-foreground">
                  没有发现新的人物或设定
                </div>
                <div className="text-xs text-muted-foreground/70">
                  这一章节延续了已有的世界观
                </div>
              </div>
            )}

            {result && (
              <>
                {/* 新人物 */}
                {result.characters.length > 0 && (
                  <Section
                    icon={<UserPlus className="h-3.5 w-3.5" />}
                    title="新人物"
                    count={result.characters.length}
                    color="text-blue-400"
                  >
                    {result.characters.map((c, i) => {
                      const key = `char-${i}`
                      return (
                        <EntityCard
                          key={key}
                          title={c.name}
                          added={addedIds.has(key)}
                          onAdd={() => handleAddCharacter(c, key)}
                        >
                          {c.personality.length > 0 && (
                            <div className="flex flex-wrap gap-1 mb-1.5">
                              {c.personality.map((p, j) => (
                                <span
                                  key={j}
                                  className="px-1.5 py-0.5 text-[10px] rounded bg-blue-500/10 text-blue-400"
                                >
                                  {p}
                                </span>
                              ))}
                            </div>
                          )}
                          <p className="text-xs text-muted-foreground line-clamp-3">
                            {c.background}
                          </p>
                          {c.appearance && (
                            <p className="text-xs text-muted-foreground/80 mt-1 line-clamp-2">
                              外貌：{c.appearance}
                            </p>
                          )}
                        </EntityCard>
                      )
                    })}
                  </Section>
                )}

                {/* 新设定 */}
                {result.worldSettings.length > 0 && (
                  <Section
                    icon={<Globe className="h-3.5 w-3.5" />}
                    title="新设定"
                    count={result.worldSettings.length}
                    color="text-purple-400"
                  >
                    {result.worldSettings.map((s, i) => {
                      const key = `set-${i}`
                      return (
                        <EntityCard
                          key={key}
                          title={s.name}
                          subtitle={typeLabels[s.type]}
                          added={addedIds.has(key)}
                          onAdd={() => handleAddSetting(s, key)}
                        >
                          <p className="text-xs text-muted-foreground line-clamp-3">
                            {s.description}
                          </p>
                        </EntityCard>
                      )
                    })}
                  </Section>
                )}

                {/* 时间线事件 */}
                {result.events.length > 0 && (
                  <Section
                    icon={<Clock className="h-3.5 w-3.5" />}
                    title="时间线事件"
                    count={result.events.length}
                    color="text-amber-400"
                  >
                    {result.events.map((e, i) => {
                      const key = `evt-${i}`
                      return (
                        <EntityCard
                          key={key}
                          title={e.time}
                          added={addedIds.has(key)}
                          onAdd={() => handleAddEvent(e, key)}
                        >
                          <p className="text-xs text-muted-foreground">
                            {e.event}
                          </p>
                        </EntityCard>
                      )
                    })}
                  </Section>
                )}

                {/* 设定冲突 */}
                {result.conflicts.length > 0 && (
                  <Section
                    icon={<AlertTriangle className="h-3.5 w-3.5" />}
                    title="设定冲突"
                    count={result.conflicts.length}
                    color="text-red-400"
                  >
                    {result.conflicts.map((c, i) => (
                      <div
                        key={i}
                        className="p-2.5 rounded border border-red-500/30 bg-red-500/5"
                      >
                        <div className="text-[10px] text-red-400 uppercase font-medium mb-0.5">
                          {conflictTypeLabels[c.type]}
                        </div>
                        <p className="text-xs text-foreground/80">{c.description}</p>
                      </div>
                    ))}
                  </Section>
                )}
              </>
            )}
          </div>
        </ScrollArea>

        {/* 底部操作栏 */}
        {result && totalItems > 0 && (
          <div className="px-4 py-3 border-t border-border flex items-center justify-between gap-2">
            <div className="text-xs text-muted-foreground">
              已添加 {addedIds.size} / {totalItems}
            </div>
            <Button
              size="sm"
              onClick={handleAddAll}
              disabled={allAdded}
            >
              {allAdded ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                  已全部添加
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                  一键全部添加
                </>
              )}
            </Button>
          </div>
        )}
      </div>
    </>
  )
}

function Section({
  icon,
  title,
  count,
  color,
  children,
}: {
  icon: React.ReactNode
  title: string
  count: number
  color: string
  children: React.ReactNode
}) {
  return (
    <div>
      <div className={cn('flex items-center gap-1.5 mb-2 text-xs font-medium', color)}>
        {icon}
        <span>{title}</span>
        <span className="text-muted-foreground">({count})</span>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  )
}

function EntityCard({
  title,
  subtitle,
  added,
  onAdd,
  children,
}: {
  title: string
  subtitle?: string
  added: boolean
  onAdd: () => void
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        'p-2.5 rounded border transition-all',
        added
          ? 'border-green-500/30 bg-green-500/5 opacity-60'
          : 'border-border bg-muted/30 hover:bg-muted/50'
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div>
          <div className="text-sm font-medium">{title}</div>
          {subtitle && (
            <div className="text-[10px] text-muted-foreground">{subtitle}</div>
          )}
        </div>
        <Button
          size="sm"
          variant={added ? 'ghost' : 'outline'}
          className="h-6 px-2 text-xs"
          onClick={onAdd}
          disabled={added}
        >
          {added ? (
            <>
              <CheckCircle2 className="h-3 w-3 mr-1" />
              已添加
            </>
          ) : (
            '添加'
          )}
        </Button>
      </div>
      {children}
    </div>
  )
}

const typeLabels: Record<WorldSetting['type'], string> = {
  magic: '力量体系',
  technology: '科技',
  politics: '政治势力',
  culture: '文化习俗',
  geography: '地理',
  history: '历史',
  rules: '世界规则',
  other: '其他',
}

const conflictTypeLabels: Record<'character' | 'setting' | 'timeline', string> = {
  character: '人物冲突',
  setting: '设定冲突',
  timeline: '时间线冲突',
}
