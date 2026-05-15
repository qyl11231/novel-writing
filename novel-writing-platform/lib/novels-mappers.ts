import type { Chapter, Novel } from './db'

type NovelStage = Novel['stage']

export interface NovelDto {
  id: string
  title: string
  description: string | null
  category: string | null
  stage: string | null
  totalWords: number
  targetWords: number
  chapterCount: number
  createdAt: string
  updatedAt: string
}

export interface ChapterDto {
  id: string
  novelId: string
  chapterNumber: number
  title: string
  contentJson: string | null
  wordCount: number
  summary: string | null
  outlineNodeId: string | null
  createdAt: string
  updatedAt: string
}

const VALID_STAGES = new Set<NovelStage>(['ideation', 'outline', 'draft', 'revision', 'final'])

function mapTimestamp(value: string) {
  const timestamp = Date.parse(value)
  return Number.isNaN(timestamp) ? Date.now() : timestamp
}

function mapStage(value: string | null): NovelStage {
  return VALID_STAGES.has(value as NovelStage) ? (value as NovelStage) : 'ideation'
}

function toChapterSummary(chapter: Chapter) {
  return {
    id: chapter.id,
    number: chapter.number,
    title: chapter.title,
    wordCount: chapter.wordCount,
  }
}

export function mapNovelDto(dto: NovelDto, chapters: Chapter[] = []): Novel {
  return {
    id: dto.id,
    title: dto.title,
    description: dto.description || '',
    category: dto.category || '',
    stage: mapStage(dto.stage),
    totalWords: dto.totalWords,
    targetWords: dto.targetWords,
    chapterCount: dto.chapterCount,
    chapters: chapters.map(toChapterSummary),
    createdAt: mapTimestamp(dto.createdAt),
    updatedAt: mapTimestamp(dto.updatedAt),
  }
}

export function mapChapterDto(dto: ChapterDto): Chapter {
  return {
    id: dto.id,
    novelId: dto.novelId,
    number: dto.chapterNumber,
    title: dto.title,
    content: dto.contentJson || '',
    wordCount: dto.wordCount,
    createdAt: mapTimestamp(dto.createdAt),
    updatedAt: mapTimestamp(dto.updatedAt),
  }
}
