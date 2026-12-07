import { describe, expect, it } from 'vitest'

import { ApiError, NetworkError, ValidationError } from '@/api'
import { useLocaleStore } from '@/stores/locale'

import { useForm } from '../useForm'

const validation = (fields: Record<string, string[]>, message = 'The given data was invalid.') =>
  new ValidationError(message, fields)

describe('useForm', () => {
  it('starts with a copy of the initial values and no errors', () => {
    const initial = { email: 'a@b.test', remember: false }
    const form = useForm(initial)

    form.values.email = 'changed@b.test'

    expect(initial.email).toBe('a@b.test')
    expect(form.processing.value).toBe(false)
    expect(form.hasErrors.value).toBe(false)
  })

  it('passes a snapshot of the values and returns the result', async () => {
    const form = useForm({ email: 'a@b.test' })

    const result = await form.submit(async (values) => {
      form.values.email = 'mutated'
      return values.email
    })

    expect(result).toBe('a@b.test')
  })

  it('maps 422 errors to fields (first message each)', async () => {
    const form = useForm({ email: '', password: '' })

    const result = await form.submit(async () => {
      throw validation({ email: ['Email is taken.', 'Second'], password: ['Too short.'] })
    })

    expect(result).toBeUndefined()
    expect(form.errors.email).toBe('Email is taken.')
    expect(form.errors.password).toBe('Too short.')
    expect(form.generalError.value).toBeNull()
    expect(form.hasErrors.value).toBe(true)
  })

  it('shows 422 messages for unknown fields as a general error', async () => {
    const form = useForm({ email: '' })

    await form.submit(async () => {
      throw validation({ token: ['This password reset token is invalid.'] })
    })

    expect(form.generalError.value).toBe('This password reset token is invalid.')
  })

  it('falls back to the 422 message when there are no field errors', async () => {
    const form = useForm({ email: '' })

    await form.submit(async () => {
      throw validation({}, 'Invalid.')
    })

    expect(form.generalError.value).toBe('Invalid.')
  })

  it('shows API error messages (e.g. throttling) as a general error', async () => {
    const form = useForm({ email: '' })

    await form.submit(async () => {
      throw new ApiError(429, 'Too many login attempts.')
    })

    expect(form.generalError.value).toBe('Too many login attempts.')
  })

  it('uses a translated fallback for API errors without a message', async () => {
    const form = useForm({ email: '' })

    await form.submit(async () => {
      throw new ApiError(500, '')
    })

    expect(form.generalError.value).toBe('Something went wrong. Please try again.')
  })

  it('shows a translated network error', async () => {
    await useLocaleStore().setLocale('ar')
    const form = useForm({ email: '' })

    await form.submit(async () => {
      throw new NetworkError()
    })

    expect(form.generalError.value).toBe('تعذّر الاتصال بالخادم. تحقق من اتصالك وحاول مرة أخرى.')
  })

  it('rethrows errors that are not API errors', async () => {
    const form = useForm({ email: '' })

    await expect(
      form.submit(async () => {
        throw new TypeError('bug')
      }),
    ).rejects.toBeInstanceOf(TypeError)
    expect(form.processing.value).toBe(false)
  })

  it('is processing while submitting and ignores a second submit', async () => {
    const form = useForm({ email: '' })
    let release: () => void = () => {}
    let calls = 0

    const first = form.submit(
      () =>
        new Promise<void>((resolve) => {
          calls++
          release = resolve
        }),
    )
    expect(form.processing.value).toBe(true)

    expect(await form.submit(async () => calls++)).toBeUndefined()
    release()
    await first

    expect(calls).toBe(1)
    expect(form.processing.value).toBe(false)
  })

  it('clears previous errors on the next submit', async () => {
    const form = useForm({ email: '' })
    await form.submit(async () => {
      throw validation({ email: ['Bad.'] })
    })

    await form.submit(async () => 'ok')

    expect(form.errors.email).toBeUndefined()
    expect(form.hasErrors.value).toBe(false)
  })

  it('sets, clears and resets errors and values', () => {
    const form = useForm({ email: 'a@b.test' })

    form.setError('email', 'Nope.')
    expect(form.errors.email).toBe('Nope.')
    form.clearError('email')
    expect(form.errors.email).toBeUndefined()

    form.values.email = 'x'
    form.setError('email', 'Nope.')
    form.reset()
    expect(form.values.email).toBe('a@b.test')
    expect(form.hasErrors.value).toBe(false)
  })
})
