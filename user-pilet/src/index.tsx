import { lazy, type ComponentType } from 'react'
import type { PiletApi } from 'shell'
import './remote.css'
import RedirectIfLoggedIn from './components/RedirectIfLoggedIn'
import {
  LOGIN_ROUTE,
  REGISTER_ROUTE,
  USER_ROUTE,
  VERIFY_ROUTE,
} from './constants/routes'
import { USER_LOGIN, USER_REGISTER } from './manifest'

const LoginPage = lazy(() => import('./pages/LoginPage'))
const RegisterPage = lazy(() => import('./pages/RegisterPage'))
const UserPage = lazy(() => import('./pages/UserPage'))
const VerifyLoginPage = lazy(() => import('./pages/VerifyLoginPage'))

// Marks this pilet's part of the page with <section data-mfe="user">, as
// the Module Federation shell did. The e2e tests find each region by it.
function inSection<P extends object>(Component: ComponentType<P>) {
  return function PiletSection(props: P) {
    return (
      <section data-mfe="user">
        <Component {...props} />
      </section>
    )
  }
}

// Sends a logged-in user home instead of showing the page.
function guarded(Page: ComponentType) {
  return function GuardedPage() {
    return (
      <RedirectIfLoggedIn>
        <Page />
      </RedirectIfLoggedIn>
    )
  }
}

export function setup(app: PiletApi) {
  app.registerPage(LOGIN_ROUTE, inSection(guarded(LoginPage)))
  // Not guarded: a new magic link replaces the current session.
  app.registerPage(VERIFY_ROUTE, inSection(VerifyLoginPage))
  app.registerPage(REGISTER_ROUTE, inSection(guarded(RegisterPage)))
  app.registerPage(USER_ROUTE, inSection(UserPage))

  // Shown on cart-pilet's checkout pages. Not guarded, as in user-mfe.
  app.registerExtension(USER_LOGIN, inSection(LoginPage))
  app.registerExtension(USER_REGISTER, inSection(RegisterPage))
}
