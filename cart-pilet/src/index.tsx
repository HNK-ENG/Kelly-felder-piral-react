import { lazy, type ComponentType } from 'react'
import type { PageComponentProps, PiletApi } from 'shell'
import './remote.css'
import {
  CART_ROUTE,
  CHECKOUT_LOGIN_ROUTE,
  CHECKOUT_REGISTER_ROUTE,
  CHECKOUT_SUCCESS_ROUTE,
} from './constants/routes'
import {
  PRODUCT_RECOMMENDATION,
  USER_LOGIN,
  USER_REGISTER,
} from './constants/extensions'

const CartPage = lazy(() => import('./pages/CartPage'))
const CheckoutLoginPage = lazy(() => import('./pages/CheckoutLoginPage'))
const CheckoutSuccessPage = lazy(() => import('./pages/CheckoutSuccessPage'))

// Renders a cart page, then the other pilets' parts of that page below it, top
// to bottom. An extension nobody has registered (yet) renders nothing.
function withExtensions(Page: ComponentType, extensions: string[]) {
  return function PageWithExtensions({ piral }: PageComponentProps) {
    return (
      <>
        <Page />
        {extensions.map((name) => (
          <piral.Extension key={name} name={name} />
        ))}
      </>
    )
  }
}

export function setup(app: PiletApi) {
  app.registerPage(
    CART_ROUTE,
    withExtensions(CartPage, [PRODUCT_RECOMMENDATION]),
  )
  app.registerPage(
    CHECKOUT_LOGIN_ROUTE,
    withExtensions(CheckoutLoginPage, [USER_LOGIN, PRODUCT_RECOMMENDATION]),
  )
  app.registerPage(
    CHECKOUT_REGISTER_ROUTE,
    withExtensions(CheckoutLoginPage, [USER_REGISTER, PRODUCT_RECOMMENDATION]),
  )
  app.registerPage(
    CHECKOUT_SUCCESS_ROUTE,
    withExtensions(CheckoutSuccessPage, [PRODUCT_RECOMMENDATION]),
  )
}
