const DEFAULT_API_BASE_URL = 'http://localhost:8080/api'

export class ApiRequestError extends Error {
  readonly status: number
  readonly details?: unknown

  constructor(
    message: string,
    status: number,
    details?: unknown
  ) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
    this.details = details
  }
}

function getApiBaseUrl() {
  const configuredBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || DEFAULT_API_BASE_URL
  return configuredBaseUrl.replace(/\/$/, '')
}

function buildUrl(path: string) {
  return `${getApiBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function getErrorMessage(payload: unknown) {
  if (!payload || typeof payload !== 'object') {
    return undefined
  }

  const record = payload as Record<string, unknown>
  if (typeof record.message === 'string') {
    return record.message
  }

  if (typeof record.error === 'string') {
    return record.error
  }

  return undefined
}

function unwrapApiResponse<T>(payload: unknown): T {
  if (!payload || typeof payload !== 'object') {
    return payload as T
  }

  const record = payload as Record<string, unknown>
  if (typeof record.code === 'number' && record.code !== 0) {
    throw new ApiRequestError(
      getErrorMessage(payload) || 'API request failed',
      200,
      payload
    )
  }

  if (typeof record.code === 'number' && 'data' in record) {
    return record.data as T
  }

  return payload as T
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(buildUrl(path), {
    ...options,
    headers,
  })

  const text = await response.text()
  const payload = text ? parseJson(text) : null

  if (!response.ok) {
    const message = getErrorMessage(payload) || `API request failed with status ${response.status}`
    throw new ApiRequestError(message, response.status, payload)
  }

  return unwrapApiResponse<T>(payload)
}
