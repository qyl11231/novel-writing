import { create } from 'zustand'
import { v4 as uuidv4 } from 'uuid'
import { draftsDB, settingsDB } from './db'
import * as novelsApi from './novels-api'
import type { Novel, Chapter, AppSettings } from './db'

type SaveContentPayload = string | { contentJson: string; plainText?: string }

interface EditorState {
  // 当前数据
  novels: Novel[]
  currentNovel: Novel | null
  currentChapter: Chapter | null
  chapters: Chapter[]

  // UI 状态
  isSaving: boolean
  saveStatus: 'saved' | 'saving' | 'unsaved'
  isLoading: boolean

  // 侧边栏状态
  leftSidebarOpen: boolean
  rightSidebarOpen: boolean

  // 设置
  settings: AppSettings

  // Actions
  loadNovels: () => Promise<void>
  loadNovel: (id: string) => Promise<void>
  loadChapter: (id: string) => Promise<void>

  createNovel: (title: string) => Promise<Novel>
  updateNovel: (novel: Partial<Novel>) => Promise<void>
  deleteNovel: (id: string) => Promise<void>

  createChapter: (novelId: string, title?: string) => Promise<Chapter>
  updateChapter: (chapter: Partial<Chapter>) => Promise<void>
  deleteChapter: (id: string) => Promise<void>

  saveContent: (content: SaveContentPayload) => Promise<void>

  setLeftSidebarOpen: (open: boolean) => void
  setRightSidebarOpen: (open: boolean) => void

  loadSettings: () => Promise<void>
  updateSettings: (settings: Partial<AppSettings>) => Promise<void>
}

function getChapterSummaries(chapters: Chapter[]): Novel['chapters'] {
  return chapters.map((chapter) => ({
    id: chapter.id,
    number: chapter.number,
    title: chapter.title,
    wordCount: chapter.wordCount,
  }))
}

function getTotalWords(chapters: Chapter[]) {
  return chapters.reduce((sum, chapter) => sum + chapter.wordCount, 0)
}

function withChapters(novel: Novel, chapters: Chapter[]): Novel {
  return {
    ...novel,
    totalWords: getTotalWords(chapters),
    chapterCount: chapters.length,
    chapters: getChapterSummaries(chapters),
  }
}

function toNovelUpdate(updates: Partial<Novel>): novelsApi.UpdateNovelInput {
  return {
    title: updates.title,
    description: updates.description,
    category: updates.category,
    stage: updates.stage,
    targetWords: updates.targetWords,
  }
}

function toChapterUpdate(updates: Partial<Chapter>): novelsApi.UpdateChapterInput {
  return {
    title: updates.title,
    contentJson: updates.content,
    wordCount: updates.wordCount,
  }
}

function hasDefinedValue(input: object) {
  return Object.values(input).some((value) => value !== undefined)
}

function countWords(text: string) {
  return text.replace(/\s/g, '').length
}

export const useEditorStore = create<EditorState>((set, get) => ({
  // 初始状态
  novels: [],
  currentNovel: null,
  currentChapter: null,
  chapters: [],
  isSaving: false,
  saveStatus: 'saved',
  isLoading: true,
  leftSidebarOpen: false,
  rightSidebarOpen: false,
  settings: {
    theme: 'dark',
    autoSaveInterval: 2000,
    editorFont: 'Georgia',
    editorFontSize: 18,
  },

  // 加载所有小说
  loadNovels: async () => {
    set({ isLoading: true })
    try {
      const novels = await novelsApi.listNovels()
      set({ novels, isLoading: false })
    } catch (error) {
      console.error('[Novel Studio] Failed to load novels:', error)
      set({ isLoading: false })
      throw error
    }
  },

  // 加载单个小说及其章节
  loadNovel: async (id: string) => {
    set({ isLoading: true })
    try {
      const [novel, chapters] = await Promise.all([
        novelsApi.getNovel(id),
        novelsApi.listChapters(id),
      ])
      const nextNovel = withChapters(novel, chapters)

      set((state) => ({
        currentNovel: nextNovel,
        currentChapter: chapters[0] || null,
        chapters,
        novels: state.novels.map((item) => (item.id === nextNovel.id ? nextNovel : item)),
        isLoading: false,
      }))
    } catch (error) {
      console.error('[Novel Studio] Failed to load novel:', error)
      set({ isLoading: false })
      throw error
    }
  },

  // 加载章节
  loadChapter: async (id: string) => {
    const chapter = await novelsApi.getChapter(id)
    set((state) => ({
      currentChapter: chapter,
      chapters: state.chapters.map((item) => (item.id === chapter.id ? chapter : item)),
    }))
  },

  // 创建小说
  createNovel: async (title: string) => {
    const created = await novelsApi.createNovel({ title, createFirstChapter: false })
    const chapters = await novelsApi.listChapters(created.id)
    const novel = withChapters(created, chapters)

    set((state) => ({
      novels: [novel, ...state.novels.filter((item) => item.id !== novel.id)],
      currentNovel: novel,
      currentChapter: null, // 创建新作品时不自动选中章节，让用户进入元空间
      chapters,
    }))

    return novel
  },

  // 更新小说
  updateNovel: async (updates: Partial<Novel>) => {
    const { currentNovel, chapters } = get()
    if (!currentNovel) return

    const input = toNovelUpdate(updates)
    if (!hasDefinedValue(input)) return

    const updated = withChapters(
      await novelsApi.updateNovel(currentNovel.id, input),
      chapters
    )

    set((state) => ({
      currentNovel: updated,
      novels: state.novels.map((item) => (item.id === updated.id ? updated : item)),
    }))
  },

  // 删除小说
  deleteNovel: async (id: string) => {
    await novelsApi.deleteNovel(id)

    set((state) => ({
      novels: state.novels.filter((item) => item.id !== id),
      currentNovel: state.currentNovel?.id === id ? null : state.currentNovel,
      currentChapter: state.currentChapter?.novelId === id ? null : state.currentChapter,
      chapters: state.currentNovel?.id === id ? [] : state.chapters,
    }))
  },

  // 创建章节
  createChapter: async (novelId: string, title?: string) => {
    const created = await novelsApi.createChapter(novelId, { title })
    const [novel, chapters] = await Promise.all([
      novelsApi.getNovel(novelId),
      novelsApi.listChapters(novelId),
    ])
    const nextNovel = withChapters(novel, chapters)
    const nextChapter = chapters.find((chapter) => chapter.id === created.id) || created

    set((state) => ({
      currentNovel: state.currentNovel?.id === novelId ? nextNovel : state.currentNovel,
      novels: state.novels.map((item) => (item.id === novelId ? nextNovel : item)),
      chapters: state.currentNovel?.id === novelId ? chapters : state.chapters,
      currentChapter: state.currentNovel?.id === novelId ? nextChapter : state.currentChapter,
    }))

    return nextChapter
  },

  // 更新章节
  updateChapter: async (updates: Partial<Chapter>) => {
    const { currentChapter } = get()
    const chapterId = updates.id || currentChapter?.id
    if (!chapterId) return

    const input = toChapterUpdate(updates)
    if (!hasDefinedValue(input)) return

    const updated = await novelsApi.updateChapter(chapterId, input)

    set((state) => {
      const chapters = state.chapters.map((chapter) =>
        chapter.id === updated.id ? updated : chapter
      )
      const currentNovel =
        state.currentNovel && state.currentNovel.id === updated.novelId
          ? withChapters({ ...state.currentNovel, updatedAt: updated.updatedAt }, chapters)
          : state.currentNovel

      return {
        currentChapter:
          state.currentChapter?.id === updated.id ? updated : state.currentChapter,
        chapters,
        currentNovel,
        novels: currentNovel
          ? state.novels.map((novel) => (novel.id === currentNovel.id ? currentNovel : novel))
          : state.novels,
      }
    })
  },

  // 删除章节
  deleteChapter: async (id: string) => {
    const { currentNovel, currentChapter } = get()
    await novelsApi.deleteChapter(id)

    if (!currentNovel) {
      set((state) => ({
        currentChapter: state.currentChapter?.id === id ? null : state.currentChapter,
        chapters: state.chapters.filter((chapter) => chapter.id !== id),
      }))
      return
    }

    const [novel, chapters] = await Promise.all([
      novelsApi.getNovel(currentNovel.id),
      novelsApi.listChapters(currentNovel.id),
    ])
    const nextNovel = withChapters(novel, chapters)
    const nextCurrentChapter =
      currentChapter?.id === id
        ? chapters[0] || null
        : chapters.find((chapter) => chapter.id === currentChapter?.id) || currentChapter

    set((state) => ({
      currentNovel: nextNovel,
      currentChapter: nextCurrentChapter,
      chapters,
      novels: state.novels.map((item) => (item.id === nextNovel.id ? nextNovel : item)),
    }))
  },

  // 保存内容（带自动保存状态）
  saveContent: async (payload: SaveContentPayload) => {
    const { currentChapter } = get()
    if (!currentChapter) return

    const contentJson = typeof payload === 'string' ? payload : payload.contentJson
    const plainText = typeof payload === 'string' ? payload : payload.plainText || payload.contentJson

    set({ saveStatus: 'saving', isSaving: true })

    try {
      await get().updateChapter({
        id: currentChapter.id,
        content: contentJson,
        wordCount: countWords(plainText),
      })

      // 草稿仍保留在本地，作为自动保存的快速恢复层。
      await draftsDB.save({
        id: uuidv4(),
        chapterId: currentChapter.id,
        content: contentJson,
        savedAt: Date.now(),
        version: 1,
      })

      set({ saveStatus: 'saved', isSaving: false })
    } catch (error) {
      console.error('[Novel Studio] Failed to save content:', error)
      set({ saveStatus: 'unsaved', isSaving: false })
    }
  },

  // 侧边栏控制
  setLeftSidebarOpen: (open: boolean) => set({ leftSidebarOpen: open }),
  setRightSidebarOpen: (open: boolean) => set({ rightSidebarOpen: open }),

  // 设置
  loadSettings: async () => {
    const settings = await settingsDB.get()
    set({ settings })
  },

  updateSettings: async (updates: Partial<AppSettings>) => {
    const { settings } = get()
    const newSettings = { ...settings, ...updates }
    await settingsDB.save(newSettings)
    set({ settings: newSettings })
  },
}))
