import { AUTH_USER_ID_COOKIE } from '../constants/auth'

export function readSessionUserId(): string | null {
  const prefix = `${AUTH_USER_ID_COOKIE}=`
  const cookie = document.cookie
    .split('; ')
    .find((entry) => entry.startsWith(prefix))
  return cookie ? decodeURIComponent(cookie.slice(prefix.length)) || null : null
}

export function forgetSessionUserId(): void {
  document.cookie = `${AUTH_USER_ID_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`
}
