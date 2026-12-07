import {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
  AxiosHeaders,
} from 'axios'
import { describe, expect, it } from 'vitest'

import {
  ApiError,
  ForbiddenError,
  NetworkError,
  normalizeError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../errors'

const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig

function axiosError(status: number, data: unknown): AxiosError {
  const response: AxiosResponse = { data, status, statusText: '', headers: {}, config }
  return new AxiosError(
    `Request failed with status code ${status}`,
    'ERR_BAD_RESPONSE',
    config,
    null,
    response,
  )
}

describe('normalizeError', () => {
  it('returns ApiErrors unchanged', () => {
    const error = new NotFoundError()
    expect(normalizeError(error)).toBe(error)
  })

  it('wraps non-axios errors', () => {
    const cause = new TypeError('boom')
    const error = normalizeError(cause)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(0)
    expect(error.message).toBe('boom')
    expect((error as { cause?: unknown }).cause).toBe(cause)
    expect(normalizeError('weird').message).toBe('Unexpected error.')
  })

  it('maps a response-less axios error to NetworkError', () => {
    const error = normalizeError(
      new AxiosError('timeout of 1000ms exceeded', 'ECONNABORTED', config),
    )
    expect(error).toBeInstanceOf(NetworkError)
    expect(error.message).toBe('timeout of 1000ms exceeded')
    expect(normalizeError(new AxiosError('', 'ERR_NETWORK', config)).message).toBe('Network error.')
  })

  it('uses default messages when the body has none', () => {
    expect(normalizeError(axiosError(401, null)).message).toBe('Unauthenticated.')
    expect(normalizeError(axiosError(403, 'html')).message).toBe('Forbidden.')
    expect(normalizeError(axiosError(404, { message: '' })).message).toBe('Not found.')
    expect(normalizeError(axiosError(500, [])).message).toBe('Request failed with status code 500')
  })

  it('maps statuses to the right classes', () => {
    expect(normalizeError(axiosError(401, {}))).toBeInstanceOf(UnauthorizedError)
    expect(normalizeError(axiosError(403, {}))).toBeInstanceOf(ForbiddenError)
    expect(normalizeError(axiosError(404, {}))).toBeInstanceOf(NotFoundError)
  })

  it('builds ValidationError fields defensively', () => {
    const error = normalizeError(
      axiosError(422, { errors: { email: ['Bad email.', 3], name: 'Required.', age: 5 } }),
    )
    expect(error).toBeInstanceOf(ValidationError)
    const validation = error as ValidationError
    expect(validation.message).toBe('The given data was invalid.')
    expect(validation.fields).toEqual({ email: ['Bad email.'], name: ['Required.'] })
    expect(validation.name).toBe('ValidationError')

    const empty = normalizeError(axiosError(422, { message: 'Invalid.' })) as ValidationError
    expect(empty.fields).toEqual({})
    expect(empty.first('email')).toBeUndefined()
  })
})
