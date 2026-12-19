const BFF_URL = import.meta.env.VITE_BFF_URL?.replace(/\/+$/, '')

if (!BFF_URL) {
  throw new Error('VITE_BFF_URL is not set. Add it to shell/.env.')
}

export async function apiGet<T>(
  path: string,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(`${BFF_URL}${path}`, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
    signal,
  })
  if (!response.ok) {
    throw new Error(`GET ${path} failed with status ${response.status}`)
  }

  return (await response.json()) as T
}
