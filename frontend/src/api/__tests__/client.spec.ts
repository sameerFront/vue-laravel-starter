import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  ApiError,
  configureApi,
  ensureCsrfCookie,
  ForbiddenError,
  http,
  NetworkError,
  NotFoundError,
  resetApiConfig,
  resetCsrfCookie,
  UnauthorizedError,
  ValidationError,
} from '..'
import { installInterceptors } from '../interceptors'
import { fakeAdapter, isCsrfCall, restoreAdapter } from '@/__tests__/helpers/fakeAdapter'

async function catchError(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise
  } catch (error) {
    return error
  }
  throw new Error('Expected the request to fail')
}

beforeEach(() => {
  resetCsrfCookie()
  resetApiConfig()
})

afterEach(() => {
  restoreAdapter()
})

describe('http instance', () => {
  it('is configured for same-origin Sanctum cookie auth', () => {
    expect(http.defaults.baseURL).toBe('/api')
    expect(http.defaults.withCredentials).toBe(true)
    expect(http.defaults.withXSRFToken).toBe(true)
    expect(http.defaults.headers.Accept).toBe('application/json')
    expect(http.defaults.headers['X-Requested-With']).toBe('XMLHttpRequest')
  })

  it('does not install interceptors twice', async () => {
    const getLocale = vi.fn<() => string>(() => 'en')
    configureApi({ getLocale })
    installInterceptors(http)
    fakeAdapter(() => ({ status: 200 }))

    await http.get('/ping')

    expect(getLocale).toHaveBeenCalledTimes(1)
  })
})

describe('error mapping', () => {
  it('maps 422 to a ValidationError with field messages', async () => {
    fakeAdapter((config) =>
      isCsrfCall(config)
        ? { status: 204 }
        : {
            status: 422,
            data: {
              message: 'The email field is required.',
              errors: { email: ['The email field is required.', 'Second.'] },
            },
          },
    )

    const error = await catchError(http.post('/register', {}))

    expect(error).toBeInstanceOf(ValidationError)
    const validation = error as ValidationError
    expect(validation.status).toBe(422)
    expect(validation.message).toBe('The email field is required.')
    expect(validation.fields.email?.[0]).toBe('The email field is required.')
    expect(validation.first('email')).toBe('The email field is required.')
    expect(validation.first('password')).toBeUndefined()
  })

  it('maps 401 to UnauthorizedError and calls onUnauthorized once', async () => {
    const onUnauthorized = vi.fn<() => void>()
    configureApi({ onUnauthorized })
    fakeAdapter(() => ({ status: 401, data: { message: 'Unauthenticated.' } }))

    const error = await catchError(http.get('/user'))

    expect(error).toBeInstanceOf(UnauthorizedError)
    expect((error as UnauthorizedError).status).toBe(401)
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
  })

  it('still rejects with UnauthorizedError when no handler is configured', async () => {
    fakeAdapter(() => ({ status: 401 }))
    expect(await catchError(http.get('/user'))).toBeInstanceOf(UnauthorizedError)
  })

  it.each([
    [403, ForbiddenError],
    [404, NotFoundError],
  ])('maps %i to its error class', async (status, ErrorClass) => {
    const onUnauthorized = vi.fn<() => void>()
    configureApi({ onUnauthorized })
    fakeAdapter(() => ({ status, data: { message: 'Nope.' } }))

    const error = await catchError(http.get('/thing'))

    expect(error).toBeInstanceOf(ErrorClass)
    expect((error as ApiError).status).toBe(status)
    expect((error as ApiError).message).toBe('Nope.')
    expect(onUnauthorized).not.toHaveBeenCalled()
  })

  it('maps other statuses to a plain ApiError', async () => {
    fakeAdapter(() => ({ status: 500, data: { message: 'Server Error' } }))

    const error = await catchError(http.get('/boom'))

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(500)
    expect((error as ApiError).message).toBe('Server Error')
  })

  it('maps a missing response to NetworkError', async () => {
    fakeAdapter(() => 'network')

    const error = await catchError(http.get('/health'))

    expect(error).toBeInstanceOf(NetworkError)
    expect((error as NetworkError).status).toBe(0)
  })

  it('passes cancellations through untouched', async () => {
    fakeAdapter(() => ({ status: 200 }))
    const controller = new AbortController()
    controller.abort()

    const error = await catchError(http.get('/slow', { signal: controller.signal }))

    expect(error).not.toBeInstanceOf(ApiError)
  })
})

describe('CSRF cookie', () => {
  it('fetches the cookie exactly once before sequential mutating requests', async () => {
    const calls = fakeAdapter(() => ({ status: 200 }))

    await http.post('/login', { email: 'a@b.c' })
    await http.post('/logout')

    expect(calls.map((c) => `${c.method} ${c.baseURL}${c.url}`)).toEqual([
      'get /sanctum/csrf-cookie',
      'post /api/login',
      'post /api/logout',
    ])
  })

  it('fetches it before PUT, PATCH and DELETE too', async () => {
    const calls = fakeAdapter(() => ({ status: 200 }))

    await http.put('/a')
    await http.patch('/b')
    await http.delete('/c')

    expect(calls.filter(isCsrfCall)).toHaveLength(1)
    expect(calls[0] && isCsrfCall(calls[0])).toBe(true)
  })

  it('never fetches the cookie for GET requests', async () => {
    const calls = fakeAdapter(() => ({ status: 200 }))

    await http.get('/user')
    await http.get('/posts')

    expect(calls.some(isCsrfCall)).toBe(false)
  })

  it('shares one in-flight request between concurrent callers', async () => {
    const calls = fakeAdapter(() => ({ status: 204 }))

    await Promise.all([ensureCsrfCookie(), ensureCsrfCookie(), http.post('/x')])

    expect(calls.filter(isCsrfCall)).toHaveLength(1)
  })

  it('fetches a fresh cookie after resetCsrfCookie()', async () => {
    const calls = fakeAdapter(() => ({ status: 200 }))

    await http.post('/login')
    resetCsrfCookie()
    await http.post('/login')

    expect(calls.filter(isCsrfCall)).toHaveLength(2)
  })

  it('retries the cookie fetch after a failure', async () => {
    let failCsrf = true
    const calls = fakeAdapter((config) => {
      if (isCsrfCall(config) && failCsrf) return 'network'
      return { status: 200 }
    })

    expect(await catchError(http.post('/login'))).toBeInstanceOf(NetworkError)
    failCsrf = false
    await http.post('/login')

    expect(calls.filter(isCsrfCall)).toHaveLength(2)
    expect(calls.filter((c) => c.url === '/login')).toHaveLength(1)
  })

  it('refreshes the cookie and retries once on 419', async () => {
    let posts = 0
    const calls = fakeAdapter((config) => {
      if (isCsrfCall(config)) return { status: 204 }
      posts += 1
      return posts === 1
        ? { status: 419, data: { message: 'CSRF token mismatch.' } }
        : { status: 200, data: { ok: true } }
    })

    const response = await http.post('/profile', { name: 'x' })

    expect(response.data).toEqual({ ok: true })
    expect(calls.map((c) => (isCsrfCall(c) ? 'csrf' : c.url))).toEqual([
      'csrf',
      '/profile',
      'csrf',
      '/profile',
    ])
  })

  it('gives up after a single retry when 419 persists', async () => {
    const calls = fakeAdapter((config) =>
      isCsrfCall(config)
        ? { status: 204 }
        : { status: 419, data: { message: 'CSRF token mismatch.' } },
    )

    const error = await catchError(http.post('/profile'))

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(419)
    expect(calls.filter((c) => c.url === '/profile')).toHaveLength(2)
    expect(calls.filter(isCsrfCall)).toHaveLength(2)
  })
})

describe('configureApi', () => {
  it('sets Accept-Language from getLocale on every request', async () => {
    let locale = 'en'
    configureApi({ getLocale: () => locale })
    const calls = fakeAdapter(() => ({ status: 200 }))

    await http.get('/a')
    locale = 'ar'
    await http.get('/b')

    expect(calls.map((c) => c.headers.get('Accept-Language'))).toEqual(['en', 'ar'])
  })

  it('does not set Accept-Language without getLocale', async () => {
    const calls = fakeAdapter(() => ({ status: 200 }))

    await http.get('/a')

    expect(calls[0]?.headers.has('Accept-Language')).toBe(false)
  })
})
