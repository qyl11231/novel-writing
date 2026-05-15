// 参考资料类型定义
export type CharacterRole = 'protagonist' | 'antagonist' | 'main' | 'supporting' | 'other'

export interface CharacterRelationship {
  characterId?: string
  characterName: string
  relationship: string
  relation?: string
}

export interface Character {
  id: string
  novelId: string
  name: string
  chineseName?: string
  age?: number
  gender?: string
  role?: CharacterRole
  personality: string[] // 主要性格特征
  background: string // 背景故事
  appearance?: string // 外貌描写
  keyInfo: Record<string, string> // 其他关键信息
  relationships: CharacterRelationship[] // 与其他角色的关系
  tags?: string[]
  createdAt: number
  updatedAt?: number
}

export type WorldSettingType =
  | 'magic'
  | 'technology'
  | 'politics'
  | 'culture'
  | 'geography'
  | 'history'
  | 'rules'
  | 'other'

export interface WorldSetting {
  id: string
  novelId: string
  type: WorldSettingType
  name: string
  description: string // 详细描写
  rules?: string[] // 规则/限制
  impact?: string // 对故事的影响
  relatedChapters?: string[] // 涉及的章节
  tags?: string[]
  createdAt: number
  updatedAt?: number
}

export type OutlineLevel = 'act' | 'macro' | 'chapter' | 'scene'
export type OutlineStatus = 'todo' | 'writing' | 'done'

export interface Outline {
  id: string
  novelId: string
  parentId?: string
  level: OutlineLevel // 幕/宏观/章节级/场景级
  title: string
  summary: string // 大纲内容
  order?: number
  status?: OutlineStatus
  keyPlots: string[] // 关键情节
  chapters?: Array<{ number: number; title: string; summary: string }>
  tags?: string[]
  createdAt: number
  updatedAt?: number
}

export type TimelineEventImportance = 'low' | 'normal' | 'medium' | 'high'

export interface TimelineEvent {
  date: string // 故事内时间
  event: string
  chapter?: number // 出现的章节
  order?: number
  importance?: TimelineEventImportance
}

export interface Timeline {
  id: string
  novelId: string
  title: string
  events: TimelineEvent[]
  createdAt: number
  updatedAt?: number
}

// IndexedDB 操作函数
let db: IDBDatabase | null = null

async function getDB(): Promise<IDBDatabase> {
  if (db) return db

  return new Promise((resolve, reject) => {
    const request = indexedDB.open('WritingStudio', 2)

    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      db = request.result
      resolve(db)
    }

    request.onupgradeneeded = (event) => {
      const database = (event.target as IDBOpenDBRequest).result

      // 现有的 store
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

      // 新增的参考资料 store
      if (!database.objectStoreNames.contains('characters')) {
        database.createObjectStore('characters', { keyPath: 'id' })
      }
      if (!database.objectStoreNames.contains('worldSettings')) {
        database.createObjectStore('worldSettings', { keyPath: 'id' })
      }
      if (!database.objectStoreNames.contains('outlines')) {
        database.createObjectStore('outlines', { keyPath: 'id' })
      }
      if (!database.objectStoreNames.contains('timelines')) {
        database.createObjectStore('timelines', { keyPath: 'id' })
      }
    }
  })
}

// Characters CRUD
export const charactersDB = {
  async getByNovelId(novelId: string): Promise<Character[]> {
    try {
      const database = await getDB()
      const transaction = database.transaction('characters', 'readonly')
      const store = transaction.objectStore('characters')

      return new Promise((resolve, reject) => {
        const request = store.getAll()
        request.onsuccess = () => {
          const characters = (request.result as Character[]).filter(
            (c) => c.novelId === novelId
          )
          resolve(characters.sort((a, b) => b.createdAt - a.createdAt))
        }
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to get characters:', error)
      return []
    }
  },

  async get(id: string): Promise<Character | undefined> {
    try {
      const database = await getDB()
      const transaction = database.transaction('characters', 'readonly')
      const store = transaction.objectStore('characters')

      return new Promise((resolve, reject) => {
        const request = store.get(id)
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to get character:', error)
      return undefined
    }
  },

  async save(character: Character): Promise<void> {
    try {
      const database = await getDB()
      const transaction = database.transaction('characters', 'readwrite')
      const store = transaction.objectStore('characters')

      return new Promise((resolve, reject) => {
        const request = store.put(character)
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to save character:', error)
    }
  },

  async delete(id: string): Promise<void> {
    try {
      const database = await getDB()
      const transaction = database.transaction('characters', 'readwrite')
      const store = transaction.objectStore('characters')

      return new Promise((resolve, reject) => {
        const request = store.delete(id)
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to delete character:', error)
    }
  },
}

// WorldSettings CRUD
export const worldSettingsDB = {
  async getByNovelId(novelId: string): Promise<WorldSetting[]> {
    try {
      const database = await getDB()
      const transaction = database.transaction('worldSettings', 'readonly')
      const store = transaction.objectStore('worldSettings')

      return new Promise((resolve, reject) => {
        const request = store.getAll()
        request.onsuccess = () => {
          const settings = (request.result as WorldSetting[]).filter(
            (s) => s.novelId === novelId
          )
          resolve(settings.sort((a, b) => b.createdAt - a.createdAt))
        }
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to get world settings:', error)
      return []
    }
  },

  async get(id: string): Promise<WorldSetting | undefined> {
    try {
      const database = await getDB()
      const transaction = database.transaction('worldSettings', 'readonly')
      const store = transaction.objectStore('worldSettings')

      return new Promise((resolve, reject) => {
        const request = store.get(id)
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to get world setting:', error)
      return undefined
    }
  },

  async save(setting: WorldSetting): Promise<void> {
    try {
      const database = await getDB()
      const transaction = database.transaction('worldSettings', 'readwrite')
      const store = transaction.objectStore('worldSettings')

      return new Promise((resolve, reject) => {
        const request = store.put(setting)
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to save world setting:', error)
    }
  },

  async delete(id: string): Promise<void> {
    try {
      const database = await getDB()
      const transaction = database.transaction('worldSettings', 'readwrite')
      const store = transaction.objectStore('worldSettings')

      return new Promise((resolve, reject) => {
        const request = store.delete(id)
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to delete world setting:', error)
    }
  },
}

// Outlines CRUD
export const outlinesDB = {
  async getByNovelId(novelId: string): Promise<Outline[]> {
    try {
      const database = await getDB()
      const transaction = database.transaction('outlines', 'readonly')
      const store = transaction.objectStore('outlines')

      return new Promise((resolve, reject) => {
        const request = store.getAll()
        request.onsuccess = () => {
          const outlines = (request.result as Outline[]).filter(
            (o) => o.novelId === novelId
          )
          resolve(outlines.sort((a, b) => b.createdAt - a.createdAt))
        }
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to get outlines:', error)
      return []
    }
  },

  async get(id: string): Promise<Outline | undefined> {
    try {
      const database = await getDB()
      const transaction = database.transaction('outlines', 'readonly')
      const store = transaction.objectStore('outlines')

      return new Promise((resolve, reject) => {
        const request = store.get(id)
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to get outline:', error)
      return undefined
    }
  },

  async save(outline: Outline): Promise<void> {
    try {
      const database = await getDB()
      const transaction = database.transaction('outlines', 'readwrite')
      const store = transaction.objectStore('outlines')

      return new Promise((resolve, reject) => {
        const request = store.put(outline)
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to save outline:', error)
    }
  },

  async delete(id: string): Promise<void> {
    try {
      const database = await getDB()
      const transaction = database.transaction('outlines', 'readwrite')
      const store = transaction.objectStore('outlines')

      return new Promise((resolve, reject) => {
        const request = store.delete(id)
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to delete outline:', error)
    }
  },
}

// Timelines CRUD
export const timelinesDB = {
  async getByNovelId(novelId: string): Promise<Timeline[]> {
    try {
      const database = await getDB()
      const transaction = database.transaction('timelines', 'readonly')
      const store = transaction.objectStore('timelines')

      return new Promise((resolve, reject) => {
        const request = store.getAll()
        request.onsuccess = () => {
          const timelines = (request.result as Timeline[]).filter(
            (t) => t.novelId === novelId
          )
          resolve(timelines.sort((a, b) => b.createdAt - a.createdAt))
        }
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to get timelines:', error)
      return []
    }
  },

  async get(id: string): Promise<Timeline | undefined> {
    try {
      const database = await getDB()
      const transaction = database.transaction('timelines', 'readonly')
      const store = transaction.objectStore('timelines')

      return new Promise((resolve, reject) => {
        const request = store.get(id)
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to get timeline:', error)
      return undefined
    }
  },

  async save(timeline: Timeline): Promise<void> {
    try {
      const database = await getDB()
      const transaction = database.transaction('timelines', 'readwrite')
      const store = transaction.objectStore('timelines')

      return new Promise((resolve, reject) => {
        const request = store.put(timeline)
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to save timeline:', error)
    }
  },

  async delete(id: string): Promise<void> {
    try {
      const database = await getDB()
      const transaction = database.transaction('timelines', 'readwrite')
      const store = transaction.objectStore('timelines')

      return new Promise((resolve, reject) => {
        const request = store.delete(id)
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error('[v0] Failed to delete timeline:', error)
    }
  },
}
