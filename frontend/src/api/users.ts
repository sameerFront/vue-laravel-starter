import type { Paginated } from '@/types/api'
import type { CreateUserPayload, UpdateUserPayload, User, UserListParams } from '@/types/user'

import { http } from './http'

interface Wrapped<T> {
  data: T
}

/**
 * User management endpoints. Nested params serialize as `filter[role]=admin`,
 * which is what Laravel's form request expects.
 */
export const usersApi = {
  async list(params: UserListParams = {}, signal?: AbortSignal): Promise<Paginated<User>> {
    const response = await http.get<Paginated<User>>('/users', { params, signal })
    return response.data
  },

  async get(id: number): Promise<User> {
    const response = await http.get<Wrapped<User>>(`/users/${id}`)
    return response.data.data
  },

  async create(payload: CreateUserPayload): Promise<User> {
    const response = await http.post<Wrapped<User>>('/users', payload)
    return response.data.data
  },

  async update(id: number, payload: UpdateUserPayload): Promise<User> {
    const response = await http.put<Wrapped<User>>(`/users/${id}`, payload)
    return response.data.data
  },

  /** Soft delete. */
  async remove(id: number): Promise<void> {
    await http.delete(`/users/${id}`)
  },
}
