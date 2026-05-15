import test from 'node:test'
import assert from 'node:assert/strict'
import { apiRequest, ApiRequestError } from '../lib/api-client.ts'

const originalFetch = globalThis.fetch

test.afterEach(() => {
  globalThis.fetch = originalFetch
})

test('unwraps ApiResponse envelope data', async () => {
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ code: 0, message: 'OK', data: { id: 'novel-1' } }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })

  const result = await apiRequest('/novels')
  assert.deepEqual(result, { id: 'novel-1' })
})

test('throws when ApiResponse code is non-zero', async () => {
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ code: 40001, message: 'bad request', data: null }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })

  await assert.rejects(
    () => apiRequest('/novels'),
    (error) => error instanceof ApiRequestError && error.message === 'bad request'
  )
})
