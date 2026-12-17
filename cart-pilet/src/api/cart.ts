import { ApiError, apiDelete, apiGet, apiPatch } from './client'
import type { CartEntry } from '../types/cart'

export async function fetchAccountCart(
  signal?: AbortSignal,
): Promise<CartEntry[]> {
  const items = await apiGet<CartEntry[]>('/api/cart/', { signal })
  return items.filter(({ quantity }) => quantity >= 1)
}

export async function setAccountCartQuantity(
  productId: string,
  quantity: number,
): Promise<number> {
  const path = `/api/cart/items/${encodeURIComponent(productId)}/`

  if (quantity >= 1) {
    const item = await apiPatch<CartEntry>(path, { quantity })
    return item.quantity
  }

  try {
    await apiDelete(path)
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 404)) throw error
  }
  return 0
}
