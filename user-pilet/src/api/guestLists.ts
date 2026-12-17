import { apiPost } from './client'
import type { CartEntry } from '../types/cart'

export async function mergeGuestFavorites(productIds: string[]): Promise<void> {
  await apiPost('/api/favorites/merge/', { productIds })
}

export async function mergeGuestCart(items: CartEntry[]): Promise<void> {
  await apiPost('/api/cart/merge/', { items })
}
