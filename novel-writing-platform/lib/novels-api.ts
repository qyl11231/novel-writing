import { apiRequest } from './api-client'
import { mapChapterDto, mapNovelDto } from './novels-mappers'
import type { Chapter, Novel } from './db'
import type { ChapterDto, NovelDto } from './novels-mappers'

type NovelStage = Novel['stage']

export interface CreateNovelInput {
  title: string
  description?: string
  category?: string
  stage?: NovelStage
  targetWords?: number
  createFirstChapter?: boolean
}

export interface UpdateNovelInput {
  title?: string
  description?: string
  category?: string
  stage?: NovelStage
  targetWords?: number
}

export interface CreateChapterInput {
  title?: string
}

export interface UpdateChapterInput {
  title?: string
  contentJson?: string
  wordCount?: number
}

export async function listNovels() {
  const novels = await apiRequest<NovelDto[]>('/novels')
  return novels.map((novel) => mapNovelDto(novel))
}

export async function getNovel(id: string, chapters: Chapter[] = []) {
  const novel = await apiRequest<NovelDto>(`/novels/${id}`)
  return mapNovelDto(novel, chapters)
}

export async function createNovel(input: CreateNovelInput) {
  const novel = await apiRequest<NovelDto>('/novels', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  return mapNovelDto(novel)
}

export async function updateNovel(id: string, input: UpdateNovelInput) {
  const novel = await apiRequest<NovelDto>(`/novels/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
  return mapNovelDto(novel)
}

export async function deleteNovel(id: string) {
  await apiRequest<void>(`/novels/${id}`, {
    method: 'DELETE',
  })
}

export async function listChapters(novelId: string) {
  const chapters = await apiRequest<ChapterDto[]>(`/novels/${novelId}/chapters`)
  return chapters.map((chapter) => mapChapterDto(chapter))
}

export async function createChapter(novelId: string, input: CreateChapterInput = {}) {
  const chapter = await apiRequest<ChapterDto>(`/novels/${novelId}/chapters`, {
    method: 'POST',
    body: JSON.stringify(input),
  })
  return mapChapterDto(chapter)
}

export async function getChapter(id: string) {
  const chapter = await apiRequest<ChapterDto>(`/chapters/${id}`)
  return mapChapterDto(chapter)
}

export async function updateChapter(id: string, input: UpdateChapterInput) {
  const chapter = await apiRequest<ChapterDto>(`/chapters/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
  return mapChapterDto(chapter)
}

export async function deleteChapter(id: string) {
  await apiRequest<void>(`/chapters/${id}`, {
    method: 'DELETE',
  })
}
