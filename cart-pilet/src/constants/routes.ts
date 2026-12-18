export const CART_PATH = '/30723'
export const CART_ROUTE = `${CART_PATH}/cart`
export const CHECKOUT_SUCCESS_ROUTE = `${CART_PATH}/checkout/success`
export const CHECKOUT_LOGIN_ROUTE = `${CART_PATH}/checkout/login`
export const CHECKOUT_REGISTER_ROUTE = `${CART_PATH}/checkout/register`

const PRODUCTS_PATH = '/30722'
export function productDetailPath(productId: string): string {
  return `${PRODUCTS_PATH}/p/${productId}`
}
