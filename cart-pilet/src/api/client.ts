// The browser calls the BFF directly (the BFF allows this app's origin, see its
// ALLOWED_ORIGINS). `credentials: 'include'` sends the BFF's HttpOnly session
// cookie along, and the BFF adds the login, so no code here touches it.
const BFF_URL = import.meta.env.VITE_BFF_URL?.replace(/\/+$/, '')

if (!BFF_URL) {
  throw new Error('VITE_BFF_URL is not set. Add it to cart-pilet/.env.')
}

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
  const url = new URL(`${BFF_URL}${path}`)

  const response = await fetch(url, {
    method,
    credentials: 'include',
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
