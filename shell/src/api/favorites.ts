import { apiGet } from './client'

export async function fetchAccountFavoritesCount(
  signal?: AbortSignal,
): Promise<number> {
  const products = await apiGet<unknown[]>('/api/favorites/', signal)
  return products.length
}
