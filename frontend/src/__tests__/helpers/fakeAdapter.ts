import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'

import { http } from '@/api'

export type FakeReply = { status: number; data?: unknown } | 'network'
export type FakeHandler = (config: InternalAxiosRequestConfig) => FakeReply

const originalAdapter = http.defaults.adapter

/** Replaces the HTTP transport of `http`; returns the list of requests it received. */
export function fakeAdapter(handler: FakeHandler): InternalAxiosRequestConfig[] {
  const calls: InternalAxiosRequestConfig[] = []
  http.defaults.adapter = async (config) => {
    calls.push(config)
    const reply = handler(config)
    if (reply === 'network') {
      throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, config)
    }
    const response: AxiosResponse = {
      data: reply.data ?? {},
      status: reply.status,
      statusText: '',
      headers: {},
      config,
    }
    if (config.validateStatus?.(reply.status) ?? true) return response
    throw new AxiosError(
      `Request failed with status code ${reply.status}`,
      AxiosError.ERR_BAD_RESPONSE,
      config,
      null,
      response,
    )
  }
  return calls
}

export function restoreAdapter(): void {
  http.defaults.adapter = originalAdapter
}

export const isCsrfCall = (config: InternalAxiosRequestConfig): boolean =>
  config.url === '/sanctum/csrf-cookie'
