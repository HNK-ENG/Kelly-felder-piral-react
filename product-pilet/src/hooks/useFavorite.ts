import { useCallback } from 'react'
import { setFavorite } from '../utils/favorites'
import { useFavoriteIds } from './useFavoriteIds'

export function useFavorite(productId: string) {
  const favoriteIds = useFavoriteIds()
  const isFavorite = favoriteIds.includes(productId)

  const toggle = useCallback(() => {
    void setFavorite(productId, !isFavorite)
  }, [productId, isFavorite])

  return { isFavorite, toggle }
}
