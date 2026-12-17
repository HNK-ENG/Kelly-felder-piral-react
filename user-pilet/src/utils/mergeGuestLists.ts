import { mergeGuestCart, mergeGuestFavorites } from '../api/guestLists'
import {
  GUEST_CART_STORAGE_KEY,
  GUEST_FAVORITES_STORAGE_KEY,
} from '../constants/guestLists'
import {
  readGuestCart,
  readGuestFavorites,
  removeGuestList,
} from './guestLists'

export async function mergeGuestLists(): Promise<void> {
  const favorites = readGuestFavorites()
  const cart = readGuestCart()
  const merges: Promise<void>[] = []

  if (favorites.length > 0) {
    merges.push(
      mergeGuestFavorites(favorites).then(
        () => removeGuestList(GUEST_FAVORITES_STORAGE_KEY),
        () => undefined, // keep the list, try again at the next login
      ),
    )
  }

  if (cart.length > 0) {
    merges.push(
      mergeGuestCart(cart).then(
        () => removeGuestList(GUEST_CART_STORAGE_KEY),
        () => undefined,
      ),
    )
  }

  await Promise.all(merges)
}
