import type { ProfilePayload, UpdatePasswordPayload, User } from '@/types/user'

import { http } from './http'

interface Wrapped<T> {
  data: T
}

/** The signed-in user's own profile. Each call returns the updated user. */
export const profileApi = {
  async update(payload: ProfilePayload): Promise<User> {
    const response = await http.put<Wrapped<User>>('/profile', payload)
    return response.data.data
  },

  /** Multipart upload; the server validates type and size (422 on `avatar`). */
  async uploadAvatar(file: File): Promise<User> {
    const body = new FormData()
    body.append('avatar', file)
    const response = await http.post<Wrapped<User>>('/profile/avatar', body)
    return response.data.data
  },

  async removeAvatar(): Promise<User> {
    const response = await http.delete<Wrapped<User>>('/profile/avatar')
    return response.data.data
  },

  async updatePassword(payload: UpdatePasswordPayload): Promise<void> {
    await http.put('/profile/password', payload)
  },
}
