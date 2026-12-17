import { apiGet } from './client'

type CartItemDto = {
  productId: string
  quantity: number
}

export async function fetchAccountCartCount(
  signal?: AbortSignal,
): Promise<number> {
  const items = await apiGet<CartItemDto[]>('/api/cart/', signal)
  return items.reduce((total, { quantity }) => total + Math.max(quantity, 0), 0)
}
