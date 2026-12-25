import { lazy, type ComponentType } from 'react'
import type { PiletApi } from 'shell'
import './remote.css'
import {
  FAV_PRODUCTS_LISTING_ROUTE,
  PRODUCTS_LISTING_ROUTE,
  productDetailPath,
} from './constants/routes'
import { PRODUCT_RECOMMENDATION } from './manifest'
import { setPiletApi } from './utils/piletApi'

const LandingPage = lazy(() => import('./pages/LandingPage'))
const ProductsPage = lazy(() => import('./pages/ProductsPage'))
const FavoritesPage = lazy(() => import('./pages/FavoritesPage'))
const ProductDetail = lazy(() => import('./pages/ProductDetail'))
const RecommendationAtCart = lazy(() => import('./pages/RecommendationAtCart'))

// Marks this pilet's part of the page with <section data-mfe="product">, as
// the Module Federation shell did. The e2e tests find each region by it.
function inSection<P extends object>(Component: ComponentType<P>) {
  return function PiletSection(props: P) {
    return (
      <section data-mfe="product">
        <Component {...props} />
      </section>
    )
  }
}

export function setup(app: PiletApi) {
  setPiletApi(app)

  app.registerPage('/', inSection(LandingPage))
  app.registerPage(PRODUCTS_LISTING_ROUTE, inSection(ProductsPage))
  app.registerPage(FAV_PRODUCTS_LISTING_ROUTE, inSection(FavoritesPage))
  app.registerPage(productDetailPath(':productId'), inSection(ProductDetail))

  app.registerExtension(PRODUCT_RECOMMENDATION, inSection(RecommendationAtCart))
}
