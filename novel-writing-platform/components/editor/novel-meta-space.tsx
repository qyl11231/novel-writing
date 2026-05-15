'use client'

import { BookOpen, Boxes, Clock3, FileText, Map, Plus, Sparkles, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { Chapter, Novel } from '@/lib/db'

interface NovelMetaSpaceProps {
  novel: Novel
  chapters: Chapter[]
  onCreateFirstChapter: () => void
  onOpenReferences: () => void
}

const metaEntries = [
  {
    title: '章节',
    description: '从这里进入正文结构，创建第一章后开始写作。',
    icon: FileText,
  },
  {
    title: '大纲',
    description: '沉淀主线、卷结构和关键转折。',
    icon: Map,
  },
  {
    title: '人物',
    description: '维护角色动机、关系和成长轨迹。',
    icon: Users,
  },
  {
    title: '世界观',
    description: '记录设定、规则、地点与组织。',
    icon: Boxes,
  },
  {
    title: '时间线',
    description: '梳理事件顺序，避免剧情冲突。',
    icon: Clock3,
  },
]

export default function NovelMetaSpace({
  novel,
  chapters,
  onCreateFirstChapter,
  onOpenReferences,
}: NovelMetaSpaceProps) {
  const hasChapters = chapters.length > 0

  return (
    <section className="min-h-full bg-[radial-gradient(circle_at_top_left,hsl(var(--primary)/0.12),transparent_34%),linear-gradient(135deg,hsl(var(--background)),hsl(var(--muted)/0.42))] px-6 py-8">
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <Card className="overflow-hidden border-primary/20 bg-card/90 shadow-lg">
          <CardHeader className="border-b bg-primary/5">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-background/80 px-3 py-1 text-xs font-medium text-primary">
                  <Sparkles className="h-3.5 w-3.5" />
                  小说元空间
                </div>
                <div>
                  <CardTitle className="text-3xl leading-tight">{novel.title}</CardTitle>
                  <CardDescription className="mt-3 max-w-2xl text-base leading-7">
                    这不是章节页，而是这本小说的项目空间。名称已经建立，接下来可以在这里定义大纲、人物、世界观和时间线，再决定何时进入正文。
                  </CardDescription>
                </div>
              </div>
              <div className="rounded-2xl border bg-background/80 p-4 text-sm text-muted-foreground">
                <div className="text-2xl font-semibold text-foreground">{chapters.length}</div>
                <div>已创建章节</div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 pt-6 md:grid-cols-[1.2fr_0.8fr]">
            <div className="rounded-2xl border bg-background/70 p-5">
              <div className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
                <BookOpen className="h-4 w-4 text-primary" />
                下一步
              </div>
              <p className="mb-5 text-sm leading-6 text-muted-foreground">
                {hasChapters
                  ? '已经有章节了，可以从左侧章节列表进入正文；也可以继续补充资料库。'
                  : '当前还没有章节。建议先在元空间里确认方向，需要进入正文时再创建第一章。'}
              </p>
              <div className="flex flex-wrap gap-3">
                {!hasChapters && (
                  <Button onClick={onCreateFirstChapter}>
                    <Plus className="mr-2 h-4 w-4" />
                    创建第一章
                  </Button>
                )}
                <Button variant="outline" onClick={onOpenReferences}>
                  打开资料库
                </Button>
              </div>
            </div>
            <div className="rounded-2xl border bg-background/70 p-5">
              <div className="text-sm font-medium text-foreground">项目定义</div>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                现在“创建小说”只负责命名，就像创建一个代码项目。章节、资料、设定和结构，都应该在这个元空间里逐步生成。
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          {metaEntries.map((entry) => {
            const Icon = entry.icon
            return (
              <Card key={entry.title} className="gap-3 bg-card/80 py-4 transition-colors hover:border-primary/30">
                <CardHeader className="gap-3 px-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-base">{entry.title}</CardTitle>
                  <CardDescription className="leading-6">{entry.description}</CardDescription>
                </CardHeader>
              </Card>
            )
          })}
        </div>
      </div>
    </section>
  )
}
