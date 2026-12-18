// The browser calls the BFF directly (the BFF allows this app's origin, see its
// ALLOWED_ORIGINS). `credentials: 'include'` sends the BFF's HttpOnly session
// cookie along, and the BFF adds the login, so no code here touches it.
const BFF_URL = import.meta.env.VITE_BFF_URL?.replace(/\/+$/, '')

if (!BFF_URL) {
  throw new Error('VITE_BFF_URL is not set. Add it to product-pilet/.env.')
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

type QueryParams = Record<string, string | number | undefined>

type RequestOptions = {
  params?: QueryParams
  signal?: AbortSignal
}

async function request(
  method: 'GET' | 'POST' | 'DELETE',
  path: string,
  body: unknown,
  { params, signal }: RequestOptions,
): Promise<Response> {
  const url = new URL(`${BFF_URL}${path}`)
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value))
  }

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

  return response
}

export async function apiGet<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const response = await request('GET', path, undefined, options)
  return (await response.json()) as T
}

export async function apiPost<T>(
  path: string,
  body?: unknown,
  options: RequestOptions = {},
): Promise<T> {
  const response = await request('POST', path, body, options)
  return (await response.json()) as T
}

export async function apiDelete(
  path: string,
  options: RequestOptions = {},
): Promise<void> {
  await request('DELETE', path, undefined, options)
}

export function isSessionExpiredError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401
}
