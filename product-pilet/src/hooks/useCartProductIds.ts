import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { fetchAccountCart } from '../api/cart'
import { CART_CHANGED_EVENT } from '../constants/cart'
import { readSessionUserId } from '../utils/session'
import { readGuestCart, subscribeToCart } from '../utils/cart'

const ID_SEPARATOR = ','

export function useCartProductIds(): string[] {
  const [userId] = useState(readSessionUserId)

  const guestSnapshot = useSyncExternalStore(subscribeToCart, () =>
    readGuestCart()
      .map(({ productId }) => productId)
      .join(ID_SEPARATOR),
  )
  const accountSnapshot = useAccountCartSnapshot(userId)

  const snapshot = userId ? accountSnapshot : guestSnapshot
  return useMemo(
    () => (snapshot ? snapshot.split(ID_SEPARATOR) : []),
    [snapshot],
  )
}

function useAccountCartSnapshot(userId: string | null): string {
  const [settled, setSettled] = useState<{
    userId: string
    snapshot: string
  } | null>(null)

  useEffect(() => {
    if (!userId) return
    let controller = new AbortController()

    const load = () => {
      controller.abort()
      controller = new AbortController()
      fetchAccountCart(controller.signal).then(
        (entries) =>
          setSettled({
            userId,
            snapshot: entries
              .map(({ productId }) => productId)
              .join(ID_SEPARATOR),
          }),
        () => undefined,
      )
    }

    load()
    window.addEventListener(CART_CHANGED_EVENT, load)
    return () => {
      controller.abort()
      window.removeEventListener(CART_CHANGED_EVENT, load)
    }
  }, [userId])

  return settled?.userId === userId ? settled.snapshot : ''
}
