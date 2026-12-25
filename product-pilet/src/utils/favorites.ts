import type { FavoritesChangedDetail } from 'shell'
import { isSessionExpiredError } from '../api/client'
import {
  addAccountFavorite,
  fetchAccountFavorites,
  removeAccountFavorite,
} from '../api/favorites'
import {
  FAVORITES_CHANGED_EVENT,
  GUEST_FAVORITES_STORAGE_KEY,
} from '../constants/favorites'
import { getPiletApi } from './piletApi'
import { readSessionUserId } from './session'

const PRODUCT_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

function isProductId(value: unknown): value is string {
  return typeof value === 'string' && PRODUCT_ID_PATTERN.test(value)
}

export function readGuestFavorites(): string[] {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(GUEST_FAVORITES_STORAGE_KEY) ?? '[]',
    )
    return Array.isArray(stored) ? stored.filter(isProductId) : []
  } catch {
    return []
  }
}

function isGuestFavorite(productId: string): boolean {
  return readGuestFavorites().includes(productId)
}

function setGuestFavorite(productId: string, isFavorite: boolean): boolean {
  const favorites = readGuestFavorites()
  const next = isFavorite
    ? [...favorites.filter((id) => id !== productId), productId]
    : favorites.filter((id) => id !== productId)
  try {
    localStorage.setItem(GUEST_FAVORITES_STORAGE_KEY, JSON.stringify(next))
  } catch {
    return isGuestFavorite(productId)
  }
  return isGuestFavorite(productId)
}

export function subscribeToGuestFavorites(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === GUEST_FAVORITES_STORAGE_KEY || event.key === null) {
      onChange()
    }
  }
  const api = getPiletApi()
  // off() finds a listener by its callback alone, so each needs its own.
  const listener = () => onChange()
  api.on(FAVORITES_CHANGED_EVENT, listener)
  window.addEventListener('storage', onStorage)
  return () => {
    api.off(FAVORITES_CHANGED_EVENT, listener)
    window.removeEventListener('storage', onStorage)
  }
}

type AccountFavorites = {
  userId: string
  ids: string[] | null
  loading: boolean
}

let account: AccountFavorites | null = null
const accountListeners = new Set<() => void>()

function notifyAccountListeners() {
  for (const listener of accountListeners) listener()
}

function setAccountIds(userId: string, ids: string[]) {
  if (account?.userId !== userId) return
  account = { ...account, ids: ids.filter(isProductId) }
  notifyAccountListeners()
}

export function loadAccountFavorites(userId: string): void {
  if (account?.userId === userId && (account.ids || account.loading)) return
  account = {
    userId,
    ids: account?.userId === userId ? account.ids : null,
    loading: true,
  }

  fetchAccountFavorites().then(
    (products) => {
      if (account?.userId !== userId) return
      account = { ...account, loading: false }
      setAccountIds(
        userId,
        products.map(({ id }) => id),
      )
    },
    () => {
      if (account?.userId !== userId) return
      account = { ...account, loading: false }
    },
  )
}

export function accountFavoritesSnapshot(userId: string): string {
  return account?.userId === userId ? (account.ids ?? []).join(',') : ''
}

export function subscribeToAccountFavorites(onChange: () => void): () => void {
  accountListeners.add(onChange)
  return () => accountListeners.delete(onChange)
}

export function replaceAccountFavorites(userId: string, ids: string[]): void {
  if (account?.userId !== userId) {
    account = { userId, ids: null, loading: false }
  }
  setAccountIds(userId, ids)
}

function isAccountFavorite(userId: string, productId: string): boolean {
  return account?.userId === userId && !!account.ids?.includes(productId)
}

function setAccountFavoriteLocally(
  userId: string,
  productId: string,
  isFavorite: boolean,
) {
  if (account?.userId !== userId || !account.ids) return
  const others = account.ids.filter((id) => id !== productId)
  setAccountIds(userId, isFavorite ? [...others, productId] : others)
}

export async function setFavorite(
  productId: string,
  isFavorite: boolean,
): Promise<void> {
  const userId = readSessionUserId()

  if (userId) {
    const before = isAccountFavorite(userId, productId)
    setAccountFavoriteLocally(userId, productId, isFavorite)
    try {
      if (isFavorite) {
        await addAccountFavorite(productId)
      } else {
        await removeAccountFavorite(productId)
      }
      dispatchFavoritesChanged({ productId, isFavorite })
      return
    } catch (error) {
      setAccountFavoriteLocally(userId, productId, before)
      if (!isSessionExpiredError(error)) return
    }
  }

  const nowFavorite = setGuestFavorite(productId, isFavorite)
  dispatchFavoritesChanged({ productId, isFavorite: nowFavorite })
}

export function dispatchFavoritesChanged(detail: FavoritesChangedDetail) {
  getPiletApi().emit(FAVORITES_CHANGED_EVENT, detail)
}
