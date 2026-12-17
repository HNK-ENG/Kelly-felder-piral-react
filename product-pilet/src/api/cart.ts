import { apiGet, apiPost } from './client'
import type { CartEntry } from '../types/cart'

export async function fetchAccountCart(
  signal?: AbortSignal,
): Promise<CartEntry[]> {
  const items = await apiGet<CartEntry[]>('/api/cart/', { signal })
  return items.filter(({ quantity }) => quantity >= 1)
}

export async function addToAccountCart(
  productId: string,
  quantity: number,
): Promise<number> {
  const item = await apiPost<CartEntry>('/api/cart/items/', {
    productId,
    quantity,
  })
  return item.quantity
}
