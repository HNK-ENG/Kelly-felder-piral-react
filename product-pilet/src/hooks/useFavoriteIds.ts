import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { readSessionUserId } from '../utils/session'
import {
  accountFavoritesSnapshot,
  loadAccountFavorites,
  readGuestFavorites,
  subscribeToAccountFavorites,
  subscribeToGuestFavorites,
} from '../utils/favorites'

export function useFavoriteIds(): string[] {
  const [userId] = useState(readSessionUserId)

  const [guestIds, setGuestIds] = useState(readGuestFavorites)
  useEffect(
    () => subscribeToGuestFavorites(() => setGuestIds(readGuestFavorites())),
    [],
  )

  useEffect(() => {
    if (userId) loadAccountFavorites(userId)
  }, [userId])
  const accountSnapshot = useSyncExternalStore(
    subscribeToAccountFavorites,
    () => (userId ? accountFavoritesSnapshot(userId) : ''),
  )
  const accountIds = useMemo(
    () => (accountSnapshot ? accountSnapshot.split(',') : []),
    [accountSnapshot],
  )

  return userId ? accountIds : guestIds
}
