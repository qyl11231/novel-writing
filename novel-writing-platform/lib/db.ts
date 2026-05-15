// 类型定义
export interface Novel {
  id: string
  title: string
  description: string
  category: string
  stage: 'ideation' | 'outline' | 'draft' | 'revision' | 'final'
  totalWords: number
  targetWords: number
  chapterCount?: number
  chapters: { id: string; number: number; title: string; wordCount: number }[]
  createdAt: number
  updatedAt: number
}

export interface Chapter {
  id: string
  novelId: string
  number: number
  title: string
  content: string // Lexical JSON 序列化
  wordCount: number
  createdAt: number
  updatedAt: number
}

export interface Draft {
  id: string
  chapterId: string
  content: string
  savedAt: number
  version: number
}

export interface AppSettings {
  theme: 'dark' | 'light'
  autoSaveInterval: number
  editorFont: string
  editorFontSize: number
}

// IndexedDB 初始化
let db: IDBDatabase | null = null

async function getDB(): Promise<IDBDatabase> {
  if (db) return db

  return new Promise((resolve, reject) => {
    const request = indexedDB.open('WritingStudio', 1)

    request.onerror = () => {
      reject(request.error)
    }

    request.onsuccess = () => {
      db = request.result
      resolve(db)
    }

    request.onupgradeneeded = (event) => {
      const database = (event.target as IDBOpenDBRequest).result

      // 创建对象存储
      if (!database.objectStoreNames.contains('novels')) {
        database.createObjectStore('novels', { keyPath: 'id' })
      }
      if (!database.objectStoreNames.contains('chapters')) {
        database.createObjectStore('chapters', { keyPath: 'id' })
      }
      if (!database.objectStoreNames.contains('drafts')) {
        database.createObjectStore('drafts', { keyPath: 'chapterId' })
      }
      if (!database.objectStoreNames.contains('settings')) {
        database.createObjectStore('settings', { keyPath: 'key' })
      }
    }
  })
}

// Novels CRUD
// 迁移兼容路径：正式作品数据从后端 API 读取和写入，保留这里用于旧本地数据导入。
export const novelsDB = {
  async getAll(): Promise<Novel[]> {
    try {
      const database = await getDB()
      const transaction = database.transaction('novels', 'readonly')
      const store = transaction.objectStore('novels')
      
      return new Promise((resolve, reject) => {
        const request = store.getAll()
        request.onsuccess = () => {
          const novels = request.result as Novel[]
          resolve(novels.sort((a, b) => b.updatedAt - a.updatedAt))
        }
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to get all novels:', error)
      return []
    }
  },

  async get(id: string): Promise<Novel | undefined> {
    try {
      const database = await getDB()
      const transaction = database.transaction('novels', 'readonly')
      const store = transaction.objectStore('novels')
      
      return new Promise((resolve, reject) => {
        const request = store.get(id)
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to get novel:', error)
      return undefined
    }
  },

  async save(novel: Novel): Promise<void> {
    try {
      const database = await getDB()
      const transaction = database.transaction('novels', 'readwrite')
      const store = transaction.objectStore('novels')
      
      return new Promise((resolve, reject) => {
        const request = store.put(novel)
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to save novel:', error)
    }
  },

  async delete(id: string): Promise<void> {
    try {
      const database = await getDB()
      const transaction = database.transaction('novels', 'readwrite')
      const store = transaction.objectStore('novels')
      
      return new Promise((resolve, reject) => {
        const request = store.delete(id)
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to delete novel:', error)
    }
  },
}

// Chapters CRUD
// 迁移兼容路径：正式章节数据从后端 API 读取和写入，保留这里用于旧本地数据导入。
export const chaptersDB = {
  async getByNovelId(novelId: string): Promise<Chapter[]> {
    try {
      const database = await getDB()
      const transaction = database.transaction('chapters', 'readonly')
      const store = transaction.objectStore('chapters')
      
      return new Promise((resolve, reject) => {
        const request = store.getAll()
        request.onsuccess = () => {
          const chapters = request.result.filter((c) => c.novelId === novelId) as Chapter[]
          resolve(chapters.sort((a, b) => a.number - b.number))
        }
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to get chapters:', error)
      return []
    }
  },

  async get(id: string): Promise<Chapter | undefined> {
    try {
      const database = await getDB()
      const transaction = database.transaction('chapters', 'readonly')
      const store = transaction.objectStore('chapters')
      
      return new Promise((resolve, reject) => {
        const request = store.get(id)
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to get chapter:', error)
      return undefined
    }
  },

  async save(chapter: Chapter): Promise<void> {
    try {
      const database = await getDB()
      const transaction = database.transaction('chapters', 'readwrite')
      const store = transaction.objectStore('chapters')
      
      return new Promise((resolve, reject) => {
        const request = store.put(chapter)
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to save chapter:', error)
    }
  },

  async delete(id: string): Promise<void> {
    try {
      const database = await getDB()
      const transaction = database.transaction('chapters', 'readwrite')
      const store = transaction.objectStore('chapters')
      
      return new Promise((resolve, reject) => {
        const request = store.delete(id)
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to delete chapter:', error)
    }
  },

  async deleteByNovelId(novelId: string): Promise<void> {
    try {
      const database = await getDB()
      const transaction = database.transaction('chapters', 'readwrite')
      const store = transaction.objectStore('chapters')
      const chapters = await this.getByNovelId(novelId)
      
      for (const chapter of chapters) {
        await new Promise<void>((resolve, reject) => {
          const request = store.delete(chapter.id)
          request.onsuccess = () => resolve()
          request.onerror = () => reject(request.error)
        })
      }
    } catch (error) {
      console.error('[v0] Failed to delete chapters by novel:', error)
    }
  },
}

// Drafts CRUD (自动保存)
export const draftsDB = {
  async getByChapterId(chapterId: string): Promise<Draft | undefined> {
    try {
      const database = await getDB()
      const transaction = database.transaction('drafts', 'readonly')
      const store = transaction.objectStore('drafts')
      
      return new Promise((resolve, reject) => {
        const request = store.get(chapterId)
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to get draft:', error)
      return undefined
    }
  },

  async save(draft: Draft): Promise<void> {
    try {
      const database = await getDB()
      const transaction = database.transaction('drafts', 'readwrite')
      const store = transaction.objectStore('drafts')
      
      return new Promise((resolve, reject) => {
        const request = store.put(draft)
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to save draft:', error)
    }
  },

  async delete(chapterId: string): Promise<void> {
    try {
      const database = await getDB()
      const transaction = database.transaction('drafts', 'readwrite')
      const store = transaction.objectStore('drafts')
      
      return new Promise((resolve, reject) => {
        const request = store.delete(chapterId)
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to delete draft:', error)
    }
  },
}

// Settings
export const settingsDB = {
  async get(): Promise<AppSettings> {
    try {
      const database = await getDB()
      const transaction = database.transaction('settings', 'readonly')
      const store = transaction.objectStore('settings')
      
      return new Promise((resolve) => {
        const request = store.get('app')
        request.onsuccess = () => {
          const settings = request.result
          resolve(settings || {
            theme: 'dark',
            autoSaveInterval: 2000,
            editorFont: 'Georgia',
            editorFontSize: 18,
          })
        }
        request.onerror = () => {
          resolve({
            theme: 'dark',
            autoSaveInterval: 2000,
            editorFont: 'Georgia',
            editorFontSize: 18,
          })
        }
      })
    } catch (error) {
      console.error('[v0] Failed to get settings:', error)
      return {
        theme: 'dark',
        autoSaveInterval: 2000,
        editorFont: 'Georgia',
        editorFontSize: 18,
      }
    }
  },

  async save(settings: AppSettings): Promise<void> {
    try {
      const database = await getDB()
      const transaction = database.transaction('settings', 'readwrite')
      const store = transaction.objectStore('settings')
      
      return new Promise((resolve, reject) => {
        const request = store.put({ key: 'app', ...settings })
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to save settings:', error)
    }
  },
}
