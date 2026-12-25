import type { EventEmitter } from 'piral-core'
import { CART_CHANGED_EVENT, GUEST_CART_STORAGE_KEY } from '../constants/cart'
import type { CartChangedDetail } from '../types/cart'

function isQuantity(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1
}

export function readGuestCartCount(): number {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(GUEST_CART_STORAGE_KEY) ?? '[]',
    )
    if (!Array.isArray(stored)) return 0
    return stored.reduce<number>((total, entry: unknown) => {
      const quantity =
        typeof entry === 'object' && entry !== null
          ? (entry as Record<string, unknown>).quantity
          : undefined
      return isQuantity(quantity) ? total + quantity : total
    }, 0)
  } catch {
    return 0
  }
}

export function subscribeToCartChanged(
  events: EventEmitter,
  onChange: (detail: CartChangedDetail) => void,
): () => void {
  // off() finds a listener by its callback alone, so each needs its own.
  const listener = (detail: CartChangedDetail) => onChange(detail)
  events.on(CART_CHANGED_EVENT, listener)
  return () => {
    events.off(CART_CHANGED_EVENT, listener)
  }
}

export function subscribeToCartDeltas(
  events: EventEmitter,
  onChange: (delta: number) => void,
): () => void {
  return subscribeToCartChanged(events, ({ quantityChange }) => {
    if (quantityChange !== 0) onChange(quantityChange)
  })
}

export function subscribeToGuestCart(
  events: EventEmitter,
  onChange: () => void,
): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === GUEST_CART_STORAGE_KEY || event.key === null) {
      onChange()
    }
  }
  const unsubscribeChanged = subscribeToCartChanged(events, onChange)
  window.addEventListener('storage', onStorage)
  return () => {
    unsubscribeChanged()
    window.removeEventListener('storage', onStorage)
  }
}
