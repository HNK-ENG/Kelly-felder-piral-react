import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { readSessionUserId } from '../utils/session'

type RedirectIfLoggedInProps = {
  children: ReactNode
}

export default function RedirectIfLoggedIn({
  children,
}: RedirectIfLoggedInProps) {
  if (readSessionUserId()) return <Navigate to="/" replace />
  return children
}
