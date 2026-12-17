import { apiPost } from './client'
import type { CartEntry } from '../types/cart'

type CheckoutRequestDto = {
  user_id: string
  items: { product_id: string; quantity: number }[]
}

type OrderDto = {
  id: string
  user: string
  status: string
  createdDate: string // ISO 8601
  items: { id: string; product: string; quantity: number; price: string }[]
}

export async function checkout(
  userId: string,
  entries: CartEntry[],
): Promise<string> {
  const body: CheckoutRequestDto = {
    user_id: userId,
    items: entries.map(({ productId, quantity }) => ({
      product_id: productId,
      quantity,
    })),
  }
  const order = await apiPost<OrderDto>('/api/checkout/', body)
  return order.id
}
