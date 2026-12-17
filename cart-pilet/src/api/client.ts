// Requests go to /api on the page's own origin, where the server
// proxies them to the BFF. The browser sends the BFF's HttpOnly session
// cookie by itself and the BFF adds the login, so no code here touches it.

export class ApiError extends Error {
  readonly status: number
  readonly body: unknown

  constructor(message: string, status: number, body: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }
}

type RequestOptions = {
  signal?: AbortSignal
}

async function request<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  body: unknown,
  { signal }: RequestOptions,
): Promise<T> {
  const url = new URL(path, window.location.origin)

  const response = await fetch(url, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  })

  if (!response.ok) {
    const errorBody: unknown = await response.json().catch(() => null)
    throw new ApiError(
      `${method} ${url.pathname} failed with status ${response.status}`,
      response.status,
      errorBody,
    )
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export function apiGet<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  return request<T>('GET', path, undefined, options)
}

export function apiPost<T>(
  path: string,
  body: unknown,
  options: RequestOptions = {},
): Promise<T> {
  return request<T>('POST', path, body, options)
}

export function apiPatch<T>(
  path: string,
  body: unknown,
  options: RequestOptions = {},
): Promise<T> {
  return request<T>('PATCH', path, body, options)
}

export function apiDelete(
  path: string,
  options: RequestOptions = {},
): Promise<void> {
  return request<void>('DELETE', path, undefined, options)
}

export function isSessionExpiredError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401
}

export function errorMessage(error: unknown): string | null {
  if (!(error instanceof ApiError)) return null
  const { body } = error
  if (typeof body === 'object' && body !== null && 'message' in body) {
    return typeof body.message === 'string' ? body.message : null
  }
  return null
}
