import { ApiError, apiDelete, apiPost } from './client'
import type { LoggedInUser, LoginLinkResult, Registration } from '../types/auth'

export async function requestLoginLink(
  email: string,
  returnTo: string,
): Promise<LoginLinkResult> {
  try {
    await apiPost('/api/auth/login/', { email, returnTo })
    return { status: 'sent' }
  } catch (error) {
    if (!(error instanceof ApiError)) return { status: 'failed' }
    switch (error.status) {
      case 404:
        return { status: 'user-not-found' }
      case 400:
        return {
          status: 'invalid-email',
          message: detailMessage(error, 'email') ?? errorMessage(error),
        }
      case 429:
        return { status: 'rate-limited' }
      default:
        return { status: 'failed' }
    }
  }
}

export async function register(
  registration: Registration,
  returnTo: string,
): Promise<void> {
  await apiPost('/api/auth/signup/', {
    email: registration.email,
    returnTo,
    phone_number: registration.phoneNumber,
    ...(registration.recoveryPhoneNumber && {
      recovery_phone_number: registration.recoveryPhoneNumber,
    }),
    street_name: registration.streetName,
    house_number: registration.houseNumber,
    postal_code: registration.postalCode,
    country: registration.country,
  })
}

// Hands the login link's token to the BFF, which checks it with the backend
// and starts the session (an HttpOnly cookie). 400: the link is not valid.
export async function logIn(linkToken: string): Promise<LoggedInUser> {
  return apiPost<LoggedInUser>('/api/auth/session/', { token: linkToken })
}

export async function logOut(): Promise<void> {
  await apiDelete('/api/auth/session/')
}

type ErrorBody = {
  message?: unknown
  details?: Record<string, unknown>
}

export function errorMessage(error: unknown): string | undefined {
  if (!(error instanceof ApiError)) return undefined
  const { message } = (error.body ?? {}) as ErrorBody
  return typeof message === 'string' ? message : undefined
}

function detailMessage(error: ApiError, apiField: string): string | undefined {
  if (error.status !== 400) return undefined
  const { details } = (error.body ?? {}) as ErrorBody
  const messages = details?.[apiField]
  return Array.isArray(messages) && typeof messages[0] === 'string'
    ? messages[0]
    : undefined
}

const registrationFields: Record<string, keyof Registration> = {
  email: 'email',
  phone_number: 'phoneNumber',
  recovery_phone_number: 'recoveryPhoneNumber',
  street_name: 'streetName',
  house_number: 'houseNumber',
  postal_code: 'postalCode',
  country: 'country',
}

export function fieldErrors(
  error: unknown,
): Partial<Record<keyof Registration, string>> {
  if (!(error instanceof ApiError)) return {}
  const errors: Partial<Record<keyof Registration, string>> = {}
  for (const [apiField, field] of Object.entries(registrationFields)) {
    const message = detailMessage(error, apiField)
    if (message) errors[field] = message
  }
  return errors
}
