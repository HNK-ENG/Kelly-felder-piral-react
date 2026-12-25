import type { EventEmitter } from 'piral-core'
import {
  FAVORITES_CHANGED_EVENT,
  GUEST_FAVORITES_STORAGE_KEY,
} from '../constants/favorites'
import type { FavoritesChangedDetail } from '../types/favorites'

export function readGuestFavorites(): string[] {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(GUEST_FAVORITES_STORAGE_KEY) ?? '[]',
    )
    return Array.isArray(stored)
      ? stored.filter((id): id is string => typeof id === 'string')
      : []
  } catch {
    return []
  }
}

export function readGuestFavoritesCount(): number {
  return readGuestFavorites().length
}

export function subscribeToFavoritesChanged(
  events: EventEmitter,
  onChange: (detail: FavoritesChangedDetail) => void,
): () => void {
  // off() finds a listener by its callback alone, so each needs its own.
  const listener = (detail: FavoritesChangedDetail) => onChange(detail)
  events.on(FAVORITES_CHANGED_EVENT, listener)
  return () => {
    events.off(FAVORITES_CHANGED_EVENT, listener)
  }
}

export function subscribeToFavoritesDeltas(
  events: EventEmitter,
  onChange: (delta: number) => void,
): () => void {
  return subscribeToFavoritesChanged(events, ({ isFavorite }) =>
    onChange(isFavorite ? 1 : -1),
  )
}

export function subscribeToGuestFavorites(
  events: EventEmitter,
  onChange: () => void,
): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === GUEST_FAVORITES_STORAGE_KEY || event.key === null) {
      onChange()
    }
  }
  const unsubscribeChanged = subscribeToFavoritesChanged(events, onChange)
  window.addEventListener('storage', onStorage)
  return () => {
    unsubscribeChanged()
    window.removeEventListener('storage', onStorage)
  }
}
