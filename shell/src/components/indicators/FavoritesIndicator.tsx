import { useCallback } from 'react'
import { useGlobalStateContext } from 'piral-core'
import { useFavoritesCount } from '../../hooks/useFavoritesCount'
import { subscribeToFavoritesDeltas } from '../../utils/favorites'
import CountIndicator from './CountIndicator'

function FavoritesIndicator() {
  const events = useGlobalStateContext()
  const subscribe = useCallback(
    (onChange: (delta: number) => void) =>
      subscribeToFavoritesDeltas(events, onChange),
    [events],
  )

  return (
    <CountIndicator
      count={useFavoritesCount()}
      subscribeToChanges={subscribe}
    />
  )
}

export default FavoritesIndicator
