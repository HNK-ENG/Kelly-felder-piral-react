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
  app.registerPage(LOGIN_ROUTE, guarded(LoginPage))
  // Not guarded: a new magic link replaces the current session.
  app.registerPage(VERIFY_ROUTE, VerifyLoginPage)
  app.registerPage(REGISTER_ROUTE, guarded(RegisterPage))
  app.registerPage(USER_ROUTE, UserPage)

  // Shown on cart-pilet's checkout pages. Not guarded, as in user-mfe.
  app.registerExtension(USER_LOGIN, LoginPage)
  app.registerExtension(USER_REGISTER, RegisterPage)
}
