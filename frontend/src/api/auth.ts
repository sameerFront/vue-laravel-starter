import type { LoginPayload, RegisterPayload, ResetPasswordPayload, User } from '@/types/user'

import { http } from './http'

interface Wrapped<T> {
  data: T
}

interface MessageBody {
  message: string
}

/** Result of asking for a new verification email. */
export type ResendVerificationResult = 'sent' | 'already-verified'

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

  /** Emails a reset link. The API answers the same way for unknown addresses. */
  async forgotPassword(email: string): Promise<string> {
    const response = await http.post<MessageBody>('/forgot-password', { email })
    return response.data.message
  },

  /** An invalid or expired token fails with a 422 on `email`. */
  async resetPassword(payload: ResetPasswordPayload): Promise<string> {
    const response = await http.post<MessageBody>('/reset-password', payload)
    return response.data.message
  },

  /** 202: a new link was sent; 204: the email is already verified. */
  async resendVerification(): Promise<ResendVerificationResult> {
    const response = await http.post('/email/verification-notification')
    return response.status === 204 ? 'already-verified' : 'sent'
  },

  /**
   * Confirms the link from the verification email. `rawQuery` (the part after `?`)
   * is forwarded untouched: the signature covers the exact path and query string.
   */
  async verifyEmail(id: string, hash: string, rawQuery: string): Promise<User> {
    const path = `/email/verify/${encodeURIComponent(id)}/${encodeURIComponent(hash)}`
    const response = await http.get<Wrapped<User>>(rawQuery ? `${path}?${rawQuery}` : path)
    return response.data.data
  },
}
