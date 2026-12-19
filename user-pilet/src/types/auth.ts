export type Registration = {
  email: string
  phoneNumber: string
  recoveryPhoneNumber: string
  streetName: string
  houseNumber: string
  postalCode: string
  country: string
}

export type LoginLinkResult =
  | { status: 'sent' }
  | { status: 'user-not-found' }
  | { status: 'invalid-email'; message?: string }
  | { status: 'rate-limited' }
  | { status: 'failed' }

export type LoggedInUser = {
  userId: string
  email: string
}
