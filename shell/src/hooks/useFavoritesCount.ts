import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { useGlobalStateContext } from 'piral-core'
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

  const events = useGlobalStateContext()
  const subscribe = useCallback(
    (onChange: () => void) => subscribeToGuestFavorites(events, onChange),
    [events],
  )
  const guestCount = useSyncExternalStore(subscribe, readGuestFavoritesCount)
  const accountCount = useAccountFavoritesCount(userId)

  return userId ? accountCount : guestCount
}

function subscribeToNothing(): () => void {
  return () => {}
}

function useAccountFavoritesCount(userId: string | null): number {
  const events = useGlobalStateContext()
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
    const unsubscribe = subscribeToFavoritesChanged(
      events,
      ({ isFavorite }) => {
        setSettled((previous) =>
          previous?.userId === userId
            ? {
                userId,
                count: Math.max(0, previous.count + (isFavorite ? 1 : -1)),
              }
            : previous,
        )
        load()
      },
    )
    return () => {
      controller.abort()
      unsubscribe()
    }
  }, [userId, events])

  return settled?.userId === userId ? settled.count : 0
}
