import { useEffect, useState, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router'
import { fetchAccountCartCount } from '../api/cart'
import { readSessionUserId } from '../utils/session'
import {
  readGuestCartCount,
  subscribeToCartChanged,
  subscribeToGuestCart,
} from '../utils/cart'

export function useCartCount(): number {
  useLocation()
  const userId = useSyncExternalStore(subscribeToNothing, readSessionUserId)

  const guestCount = useSyncExternalStore(
    subscribeToGuestCart,
    readGuestCartCount,
  )
  const accountCount = useAccountCartCount(userId)

  return userId ? accountCount : guestCount
}

function subscribeToNothing(): () => void {
  return () => {}
}

function useAccountCartCount(userId: string | null): number {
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
      fetchAccountCartCount(controller.signal).then(
        (count) => setSettled({ userId, count }),
        () => undefined,
      )
    }

    load()
    const unsubscribe = subscribeToCartChanged(({ quantityChange }) => {
      setSettled((previous) =>
        previous?.userId === userId
          ? { userId, count: Math.max(0, previous.count + quantityChange) }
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
