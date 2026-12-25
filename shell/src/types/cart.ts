export type CartChangedDetail = {
  productId: string
  quantity: number
  quantityChange: number
}

// The pilets get this type through the shell's emulator package.
declare module 'piral-core/lib/types/custom' {
  interface PiralCustomEventMap {
    'cart:changed': CartChangedDetail
  }
}
