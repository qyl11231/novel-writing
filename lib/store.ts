import { create } from 'zustand'
import { v4 as uuidv4 } from 'uuid'
import { novelsDB, chaptersDB, draftsDB, settingsDB } from './db'
import type { Novel, Chapter, AppSettings } from './db'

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
  
  saveContent: (content: string) => Promise<void>
  
  setLeftSidebarOpen: (open: boolean) => void
  setRightSidebarOpen: (open: boolean) => void
  
  loadSettings: () => Promise<void>
  updateSettings: (settings: Partial<AppSettings>) => Promise<void>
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
    const novels = await novelsDB.getAll()
    set({ novels })
  },

  // 加载单个小说及其章节
  loadNovel: async (id: string) => {
    const novel = await novelsDB.get(id)
    if (novel) {
      const chapters = await chaptersDB.getByNovelId(id)
      set({ currentNovel: novel, chapters })
      // 如果有章节，加载第一个
      if (chapters.length > 0) {
        get().loadChapter(chapters[0].id)
      }
    }
  },

  // 加载章节
  loadChapter: async (id: string) => {
    const chapter = await chaptersDB.get(id)
    if (chapter) {
      set({ currentChapter: chapter })
    }
  },

  // 创建小说
  createNovel: async (title: string) => {
    const now = Date.now()
    const novel: Novel = {
      id: uuidv4(),
      title,
      description: '',
      category: '',
      stage: 'ideation',
      totalWords: 0,
      targetWords: 50000,
      chapters: [],
      createdAt: now,
      updatedAt: now,
    }
    await novelsDB.save(novel)
    
    // 创建第一个章节
    const chapter: Chapter = {
      id: uuidv4(),
      novelId: novel.id,
      number: 1,
      title: '第一章',
      content: '',
      wordCount: 0,
      createdAt: now,
      updatedAt: now,
    }
    await chaptersDB.save(chapter)
    
    // 更新小说的章节列表
    novel.chapters = [{ id: chapter.id, number: 1, title: chapter.title, wordCount: 0 }]
    await novelsDB.save(novel)
    
    set((state) => ({
      novels: [novel, ...state.novels],
      currentNovel: novel,
      currentChapter: chapter,
      chapters: [chapter],
    }))
    
    return novel
  },

  // 更新小说
  updateNovel: async (updates: Partial<Novel>) => {
    const { currentNovel } = get()
    if (!currentNovel) return
    
    const updated = { ...currentNovel, ...updates, updatedAt: Date.now() }
    await novelsDB.save(updated)
    
    set((state) => ({
      currentNovel: updated,
      novels: state.novels.map((n) => (n.id === updated.id ? updated : n)),
    }))
  },

  // 删除小说
  deleteNovel: async (id: string) => {
    await novelsDB.delete(id)
    await chaptersDB.deleteByNovelId(id)
    
    set((state) => ({
      novels: state.novels.filter((n) => n.id !== id),
      currentNovel: state.currentNovel?.id === id ? null : state.currentNovel,
      currentChapter: state.currentChapter?.novelId === id ? null : state.currentChapter,
      chapters: state.currentNovel?.id === id ? [] : state.chapters,
    }))
  },

  // 创建章节
  createChapter: async (novelId: string, title?: string) => {
    const { chapters, currentNovel } = get()
    const newNumber = chapters.length + 1
    const now = Date.now()
    
    const chapter: Chapter = {
      id: uuidv4(),
      novelId,
      number: newNumber,
      title: title || `第${newNumber}章`,
      content: '',
      wordCount: 0,
      createdAt: now,
      updatedAt: now,
    }
    
    await chaptersDB.save(chapter)
    
    // 更新小说的章节列表
    if (currentNovel) {
      const updatedChapters = [
        ...currentNovel.chapters,
        { id: chapter.id, number: newNumber, title: chapter.title, wordCount: 0 },
      ]
      await get().updateNovel({ chapters: updatedChapters })
    }
    
    set((state) => ({
      chapters: [...state.chapters, chapter],
      currentChapter: chapter,
    }))
    
    return chapter
  },

  // 更新章节
  updateChapter: async (updates: Partial<Chapter>) => {
    const { currentChapter, currentNovel } = get()
    if (!currentChapter) return
    
    const updated = { ...currentChapter, ...updates, updatedAt: Date.now() }
    await chaptersDB.save(updated)
    
    // 更新小说的章节列表
    if (currentNovel) {
      const updatedChapterList = currentNovel.chapters.map((c) =>
        c.id === updated.id
          ? { ...c, title: updated.title, wordCount: updated.wordCount }
          : c
      )
      const totalWords = updatedChapterList.reduce((sum, c) => sum + c.wordCount, 0)
      await get().updateNovel({ chapters: updatedChapterList, totalWords })
    }
    
    set((state) => ({
      currentChapter: updated,
      chapters: state.chapters.map((c) => (c.id === updated.id ? updated : c)),
    }))
  },

  // 删除章节
  deleteChapter: async (id: string) => {
    await chaptersDB.delete(id)
    
    const { chapters, currentNovel, currentChapter } = get()
    const newChapters = chapters.filter((c) => c.id !== id)
    
    // 重新编号
    newChapters.forEach((c, i) => {
      c.number = i + 1
    })
    
    // 更新小说
    if (currentNovel) {
      const updatedChapterList = newChapters.map((c) => ({
        id: c.id,
        number: c.number,
        title: c.title,
        wordCount: c.wordCount,
      }))
      await get().updateNovel({ chapters: updatedChapterList })
    }
    
    set({
      chapters: newChapters,
      currentChapter: currentChapter?.id === id ? (newChapters[0] || null) : currentChapter,
    })
  },

  // 保存内容（带自动保存状态）
  saveContent: async (content: string) => {
    const { currentChapter } = get()
    if (!currentChapter) return
    
    set({ saveStatus: 'saving', isSaving: true })
    
    // 计算字数（中文按字符计算）
    const wordCount = content.replace(/\s/g, '').length
    
    await get().updateChapter({ content, wordCount })
    
    // 保存草稿
    await draftsDB.save({
      id: uuidv4(),
      chapterId: currentChapter.id,
      content,
      savedAt: Date.now(),
      version: 1,
    })
    
    set({ saveStatus: 'saved', isSaving: false })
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
