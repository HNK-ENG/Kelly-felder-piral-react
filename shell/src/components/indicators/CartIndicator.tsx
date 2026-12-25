import { useCallback } from 'react'
import { useGlobalStateContext } from 'piral-core'
import { useCartCount } from '../../hooks/useCartCount'
import { subscribeToCartDeltas } from '../../utils/cart'
import CountIndicator from './CountIndicator'

function CartIndicator() {
  const events = useGlobalStateContext()
  const subscribe = useCallback(
    (onChange: (delta: number) => void) =>
      subscribeToCartDeltas(events, onChange),
    [events],
  )

  return (
    <CountIndicator count={useCartCount()} subscribeToChanges={subscribe} />
  )
}

export default CartIndicator
