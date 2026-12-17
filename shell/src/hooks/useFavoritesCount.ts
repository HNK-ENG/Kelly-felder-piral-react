import { useEffect, useState, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router'
import { fetchAccountFavoritesCount } from '../api/favorites'
import { readSessionUserId } from '../utils/session'
import {
  readGuestFavoritesCount,
  subscribeToFavoritesChanged,
  subscribeToGuestFavorites,
} from '../utils/favorites'

export function useFavoritesCount(): number {
  useLocation()

  const userId = useSyncExternalStore(subscribeToNothing, readSessionUserId)

  const guestCount = useSyncExternalStore(
    subscribeToGuestFavorites,
    readGuestFavoritesCount,
  )
  const accountCount = useAccountFavoritesCount(userId)

  return userId ? accountCount : guestCount
}

function subscribeToNothing(): () => void {
  return () => {}
}

function useAccountFavoritesCount(userId: string | null): number {
  const [settled, setSettled] = useState<{
    userId: string
    count: number
  } | null>(null)

  useEffect(() => {
    if (!userId) return
    let controller = new AbortController()

    const load = () => {
      controller.abort()
      controller = new AbortController()
      fetchAccountFavoritesCount(controller.signal).then(
        (count) => setSettled({ userId, count }),
        () => undefined,
      )
    }

    load()
    const unsubscribe = subscribeToFavoritesChanged(({ isFavorite }) => {
      setSettled((previous) =>
        previous?.userId === userId
          ? {
              userId,
              count: Math.max(0, previous.count + (isFavorite ? 1 : -1)),
            }
          : previous,
      )
      load()
    })
    return () => {
      controller.abort()
      unsubscribe()
    }
  }, [userId])

  return settled?.userId === userId ? settled.count : 0
}
