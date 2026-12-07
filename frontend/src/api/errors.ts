import axios from 'axios'

import type { ErrorBody, ValidationErrorBody } from '@/types/api'

/** Same shape as the ES2022 'ErrorOptions' (not available in every tsconfig lib of this repo). */
export interface ApiErrorOptions {
  cause?: unknown
}

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string, options?: ApiErrorOptions) {
    super(message)
    this.name = 'ApiError'
    if (options && 'cause' in options) {
      Object.defineProperty(this, 'cause', {
        value: options.cause,
        writable: true,
        configurable: true,
      })
    }
    this.status = status
  }
}

export class ValidationError extends ApiError {
  readonly fields: Record<string, string[]>

  constructor(message: string, fields: Record<string, string[]>, options?: ApiErrorOptions) {
    super(422, message, options)
    this.name = 'ValidationError'
    this.fields = fields
  }

  /** First message for a field, if any. */
  first(field: string): string | undefined {
    return this.fields[field]?.[0]
  }
}

export class UnauthorizedError extends ApiError {
  constructor(message = 'Unauthenticated.', options?: ApiErrorOptions) {
    super(401, message, options)
    this.name = 'UnauthorizedError'
  }
}

export class ForbiddenError extends ApiError {
  constructor(message = 'Forbidden.', options?: ApiErrorOptions) {
    super(403, message, options)
    this.name = 'ForbiddenError'
  }
}

export class NotFoundError extends ApiError {
  constructor(message = 'Not found.', options?: ApiErrorOptions) {
    super(404, message, options)
    this.name = 'NotFoundError'
  }
}

/** The request never got a response (offline, DNS, CORS, timeout...). */
export class NetworkError extends ApiError {
  constructor(message = 'Network error.', options?: ApiErrorOptions) {
    super(0, message, options)
    this.name = 'NetworkError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function messageOf(body: unknown): string | undefined {
  if (!isRecord(body)) return undefined
  const { message } = body as ErrorBody
  return typeof message === 'string' && message !== '' ? message : undefined
}

function fieldsOf(body: unknown): ValidationErrorBody['errors'] {
  if (!isRecord(body) || !isRecord(body.errors)) return {}
  const fields: Record<string, string[]> = {}
  for (const [field, messages] of Object.entries(body.errors)) {
    if (Array.isArray(messages)) {
      fields[field] = messages.filter((m): m is string => typeof m === 'string')
    } else if (typeof messages === 'string') {
      fields[field] = [messages]
    }
  }
  return fields
}

/** Converts any thrown value (usually an AxiosError) into a typed ApiError. */
export function normalizeError(error: unknown): ApiError {
  if (error instanceof ApiError) return error

  if (!axios.isAxiosError(error)) {
    const message = error instanceof Error ? error.message : 'Unexpected error.'
    return new ApiError(0, message, { cause: error })
  }

  const { response } = error
  if (!response) return new NetworkError(error.message || undefined, { cause: error })

  const body: unknown = response.data
  const message = messageOf(body)
  const options = { cause: error }

  switch (response.status) {
    case 401:
      return new UnauthorizedError(message, options)
    case 403:
      return new ForbiddenError(message, options)
    case 404:
      return new NotFoundError(message, options)
    case 422:
      return new ValidationError(message ?? 'The given data was invalid.', fieldsOf(body), options)
    default:
      return new ApiError(response.status, message ?? error.message, options)
  }
}
