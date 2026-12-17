import { apiDelete, apiGet, apiPost } from './client'
import { toProductSummary, type ProductListDto } from './products'
import type { ProductSummary } from '../types/catalog'

export async function fetchAccountFavorites(
  signal?: AbortSignal,
): Promise<ProductSummary[]> {
  const data = await apiGet<ProductListDto[]>('/api/favorites/', { signal })
  return data.map(toProductSummary)
}

export async function addAccountFavorite(
  productId: string,
  signal?: AbortSignal,
): Promise<void> {
  await apiPost<ProductListDto>(
    `/api/favorites/${encodeURIComponent(productId)}/`,
    undefined,
    { signal },
  )
}

export async function removeAccountFavorite(
  productId: string,
  signal?: AbortSignal,
): Promise<void> {
  await apiDelete(`/api/favorites/${encodeURIComponent(productId)}/`, {
    signal,
  })
}
