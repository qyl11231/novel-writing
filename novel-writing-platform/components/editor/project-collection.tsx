'use client'

import { ArrowRight, BookOpen, FolderKanban, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { Novel } from '@/lib/db'

interface ProjectCollectionProps {
  novels: Novel[]
  novelName: string
  isCreatingNovel: boolean
  onNovelNameChange: (name: string) => void
  onCreateNovel: () => void
  onOpenNovel: (novelId: string) => void
}

const stageLabels: Record<Novel['stage'], string> = {
  ideation: '构思',
  outline: '大纲',
  draft: '初稿',
  revision: '修改',
  final: '定稿',
}

export default function ProjectCollection({
  novels,
  novelName,
  isCreatingNovel,
  onNovelNameChange,
  onCreateNovel,
  onOpenNovel,
}: ProjectCollectionProps) {
  const hasNovels = novels.length > 0

  return (
    <main className="min-h-screen overflow-auto bg-[radial-gradient(circle_at_top_left,hsl(var(--primary)/0.14),transparent_34%),linear-gradient(135deg,hsl(var(--background)),hsl(var(--muted)/0.48))] px-6 py-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <section className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-end">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-background/80 px-3 py-1 text-xs font-medium text-primary">
              <FolderKanban className="h-3.5 w-3.5" />
              作品集
            </div>
            <div>
              <h1 className="text-4xl font-bold tracking-tight text-foreground md:text-5xl">
                先创建作品，再进入它的元空间
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">
                这里是所有小说项目的首页。创建作品只需要命名；点击作品卡片后，进入该作品的元空间，再继续定义大纲、人物、世界观和章节。
              </p>
            </div>
          </div>

          <Card className="border-primary/20 bg-card/90 shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl">创建作品</CardTitle>
              <CardDescription>
                像新建一个代码项目一样，先给小说命名。
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                className="flex flex-col gap-3"
                onSubmit={(event) => {
                  event.preventDefault()
                  onCreateNovel()
                }}
              >
                <div className="space-y-2">
                  <Label htmlFor="collection-novel-name">小说名称</Label>
                  <Input
                    id="collection-novel-name"
                    value={novelName}
                    onChange={(event) => onNovelNameChange(event.target.value)}
                    placeholder="例如：雾港来信"
                  />
                </div>
                <Button type="submit" disabled={!novelName.trim() || isCreatingNovel}>
                  <Plus className="mr-2 h-4 w-4" />
                  {isCreatingNovel ? '创建中...' : '创建作品'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-foreground">我的作品</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {hasNovels ? `共 ${novels.length} 部作品` : '还没有作品，先从右上方创建一个。'}
              </p>
            </div>
          </div>

          {hasNovels ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {novels.map((novel) => (
                <button
                  key={novel.id}
                  className="group text-left"
                  onClick={() => onOpenNovel(novel.id)}
                >
                  <Card className="h-full bg-card/86 py-5 transition-all hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-lg">
                    <CardHeader className="gap-4 px-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                          <BookOpen className="h-5 w-5" />
                        </div>
                        <ArrowRight className="mt-2 h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                      </div>
                      <div>
                        <CardTitle className="line-clamp-2 text-lg leading-6">
                          {novel.title}
                        </CardTitle>
                        <CardDescription className="mt-2">
                          点击进入元空间
                        </CardDescription>
                      </div>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-2 px-5 text-xs text-muted-foreground">
                      <span className="rounded-full bg-muted px-2.5 py-1">
                        {stageLabels[novel.stage]}
                      </span>
                      <span className="rounded-full bg-muted px-2.5 py-1">
                        {novel.chapterCount ?? novel.chapters.length} 章
                      </span>
                      <span className="rounded-full bg-muted px-2.5 py-1">
                        {novel.totalWords.toLocaleString()} 字
                      </span>
                    </CardContent>
                  </Card>
                </button>
              ))}
            </div>
          ) : (
            <Card className="border-dashed bg-card/70 py-12">
              <CardContent className="flex flex-col items-center text-center">
                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <BookOpen className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">作品集还是空的</h3>
                <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                  创建第一部作品后，它会出现在这里。你可以再点击作品进入元空间。
                </p>
              </CardContent>
            </Card>
          )}
        </section>
      </div>
    </main>
  )
}
