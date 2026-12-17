import { lazy } from 'react'
import type { PiletApi } from 'shell'
import './remote.css'
import {
  FAV_PRODUCTS_LISTING_ROUTE,
  PRODUCTS_LISTING_ROUTE,
  productDetailPath,
} from './constants/routes'
import { PRODUCT_RECOMMENDATION } from './manifest'

const LandingPage = lazy(() => import('./pages/LandingPage'))
const ProductsPage = lazy(() => import('./pages/ProductsPage'))
const FavoritesPage = lazy(() => import('./pages/FavoritesPage'))
const ProductDetail = lazy(() => import('./pages/ProductDetail'))
const RecommendationAtCart = lazy(() => import('./pages/RecommendationAtCart'))

export function setup(app: PiletApi) {
  app.registerPage('/', LandingPage)
  app.registerPage(PRODUCTS_LISTING_ROUTE, ProductsPage)
  app.registerPage(FAV_PRODUCTS_LISTING_ROUTE, FavoritesPage)
  app.registerPage(productDetailPath(':productId'), ProductDetail)

  app.registerExtension(PRODUCT_RECOMMENDATION, RecommendationAtCart)
}
