import type { CartChangedDetail } from 'shell'
import { CART_CHANGED_EVENT, GUEST_CART_STORAGE_KEY } from '../constants/cart'
import type { CartEntry } from '../types/cart'
import { getPiletApi } from './piletApi'

const PRODUCT_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

function isCartEntry(value: unknown): value is CartEntry {
  if (typeof value !== 'object' || value === null) return false
  const { productId, quantity } = value as Record<string, unknown>
  return (
    typeof productId === 'string' &&
    PRODUCT_ID_PATTERN.test(productId) &&
    Number.isInteger(quantity) &&
    (quantity as number) >= 1
  )
}

export function readGuestCart(): CartEntry[] {
  let stored: unknown
  try {
    stored = JSON.parse(localStorage.getItem(GUEST_CART_STORAGE_KEY) ?? '[]')
  } catch {
    return []
  }
  if (!Array.isArray(stored)) return []

  const quantities = new Map<string, number>()
  for (const entry of stored.filter(isCartEntry)) {
    quantities.set(
      entry.productId,
      (quantities.get(entry.productId) ?? 0) + entry.quantity,
    )
  }
  return [...quantities].map(([productId, quantity]) => ({
    productId,
    quantity,
  }))
}

export function guestCartQuantity(productId: string): number {
  return (
    readGuestCart().find((entry) => entry.productId === productId)?.quantity ??
    0
  )
}

function writeGuestCart(entries: CartEntry[]) {
  try {
    localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(entries))
  } catch {
    return
  }
}

export function setGuestCartQuantity(
  productId: string,
  quantity: number,
): number {
  const entries = readGuestCart()
  const next =
    quantity >= 1
      ? entries.map((entry) =>
          entry.productId === productId ? { ...entry, quantity } : entry,
        )
      : entries.filter((entry) => entry.productId !== productId)
  writeGuestCart(next)
  return guestCartQuantity(productId)
}

export function dispatchCartChanged(detail: CartChangedDetail) {
  getPiletApi().emit(CART_CHANGED_EVENT, detail)
}

export function subscribeToCartChanged(onChange: () => void): () => void {
  const api = getPiletApi()
  // off() finds a listener by its callback alone, so each needs its own.
  const listener = () => onChange()
  api.on(CART_CHANGED_EVENT, listener)
  return () => {
    api.off(CART_CHANGED_EVENT, listener)
  }
}

export function subscribeToCart(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === GUEST_CART_STORAGE_KEY || event.key === null) {
      onChange()
    }
  }
  const unsubscribeChanged = subscribeToCartChanged(onChange)
  window.addEventListener('storage', onStorage)
  return () => {
    unsubscribeChanged()
    window.removeEventListener('storage', onStorage)
  }
}
