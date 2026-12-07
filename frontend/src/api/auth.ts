import type { LoginPayload, RegisterPayload, User } from '@/types/user'

import { http } from './http'

interface Wrapped<T> {
  data: T
}

/** Session (cookie) auth endpoints. CSRF is handled by the client interceptors. */
export const authApi = {
  async me(): Promise<User> {
    const response = await http.get<Wrapped<User>>('/user')
    return response.data.data
  },

  async login(payload: LoginPayload): Promise<User> {
    const response = await http.post<Wrapped<User>>('/login', payload)
    return response.data.data
  },

  async register(payload: RegisterPayload): Promise<User> {
    const response = await http.post<Wrapped<User>>('/register', payload)
    return response.data.data
  },

  async logout(): Promise<void> {
    await http.post('/logout')
  },
}
