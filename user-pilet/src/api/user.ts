import { apiGet } from './client'
import type { UserDetails } from '../types/user'

export async function fetchUserDetails(
  userId: string,
  signal?: AbortSignal,
): Promise<UserDetails> {
  return apiGet<UserDetails>(
    `/api/users/?userId=${encodeURIComponent(userId)}`,
    { signal },
  )
}
