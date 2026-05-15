import test from 'node:test'
import assert from 'node:assert/strict'
import { mapChapterDto, mapNovelDto } from '../lib/novels-mappers.ts'

test('maps backend novel dto to frontend novel shape', () => {
  const novel = mapNovelDto({
    id: 'novel-1',
    title: '长夜',
    description: '一部测试作品',
    category: 'fantasy',
    stage: 'draft',
    totalWords: 1200,
    targetWords: 50000,
    chapterCount: 2,
    createdAt: '2026-05-14T10:00:00',
    updatedAt: '2026-05-14T11:00:00',
  })

  assert.equal(novel.id, 'novel-1')
  assert.equal(novel.stage, 'draft')
  assert.equal(novel.chapterCount, 2)
  assert.deepEqual(novel.chapters, [])
  assert.equal(novel.createdAt, Date.parse('2026-05-14T10:00:00'))
  assert.equal(novel.updatedAt, Date.parse('2026-05-14T11:00:00'))
})

test('maps backend chapter dto to frontend chapter shape', () => {
  const chapter = mapChapterDto({
    id: 'chapter-1',
    novelId: 'novel-1',
    chapterNumber: 3,
    title: '第三章',
    contentJson: '{"root":{}}',
    wordCount: 88,
    summary: null,
    outlineNodeId: null,
    createdAt: '2026-05-14T10:00:00',
    updatedAt: '2026-05-14T11:00:00',
  })

  assert.equal(chapter.id, 'chapter-1')
  assert.equal(chapter.novelId, 'novel-1')
  assert.equal(chapter.number, 3)
  assert.equal(chapter.content, '{"root":{}}')
  assert.equal(chapter.wordCount, 88)
})
