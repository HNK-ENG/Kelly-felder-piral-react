export type FavoritesChangedDetail = {
  productId: string
  isFavorite: boolean
}

// The pilets get this type through the shell's emulator package.
declare module 'piral-core/lib/types/custom' {
  interface PiralCustomEventMap {
    'favorites:changed': FavoritesChangedDetail
  }
}
