export type OrderStatus = 'pending' | 'completed' | 'cancelled'

export type OrderProduct = {
  productId: string
  name: string
  imageUrl: string
  price: number
  quantity: number
}

export type Order = {
  orderId: string
  status: OrderStatus
  createdDate: string
  products: OrderProduct[]
}
