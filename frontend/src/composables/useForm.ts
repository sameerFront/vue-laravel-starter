import { computed, reactive, ref, type UnwrapRef } from 'vue'

import { ApiError, NetworkError, ValidationError } from '@/api'
import { i18n } from '@/plugins/i18n'

type Field<T> = Extract<keyof T, string>
type FieldErrors<T> = Partial<Record<Field<T>, string>>

/**
 * Form state for API-backed forms.
 *
 * - `values`: reactive copy of the initial values
 * - `errors`: first server validation message per field (422)
 * - `generalError`: message for failures that aren't tied to a field
 *   (throttling, network, 500...), or 422 messages for unknown fields
 * - `processing`: true while `submit` runs; a second submit is ignored
 *
 * @example
 * const form = useForm({ email: '', password: '' })
 * await form.submit((values) => auth.login(values))
 */
export function useForm<T extends Record<string, unknown>>(initial: T) {
  const values = reactive(structuredClone(initial)) as UnwrapRef<T>
  // Stored loosely, exposed with the form's field names.
  const fieldErrors = reactive<Record<string, string>>({})
  const errors = fieldErrors as FieldErrors<T>
  const generalError = ref<string | null>(null)
  const processing = ref(false)

  const hasErrors = computed(
    () => generalError.value !== null || Object.keys(fieldErrors).length > 0,
  )

  function clearError(field: Field<T>): void {
    delete fieldErrors[field]
  }

  function clearErrors(): void {
    for (const field of Object.keys(fieldErrors)) delete fieldErrors[field]
    generalError.value = null
  }

  function setError(field: Field<T>, message: string): void {
    fieldErrors[field] = message
  }

  function reset(): void {
    Object.assign(values, structuredClone(initial))
    clearErrors()
  }

  function isField(name: string): name is Field<T> {
    return Object.prototype.hasOwnProperty.call(initial, name)
  }

  function handleError(error: unknown): void {
    if (error instanceof ValidationError) {
      const unknownFieldMessages: string[] = []

      for (const [field, messages] of Object.entries(error.fields)) {
        const [first] = messages
        if (first === undefined) continue
        if (isField(field)) fieldErrors[field] = first
        else unknownFieldMessages.push(first)
      }

      if (unknownFieldMessages.length > 0 || Object.keys(error.fields).length === 0) {
        generalError.value = unknownFieldMessages[0] ?? error.message
      }
      return
    }

    if (error instanceof NetworkError) {
      generalError.value = i18n.global.t('form.networkError')
      return
    }

    if (error instanceof ApiError) {
      generalError.value = error.message || i18n.global.t('form.unexpectedError')
      return
    }

    throw error
  }

  /**
   * Runs `action` with a snapshot of the values. Resolves to its result, or to
   * `undefined` when it failed with an API error (now shown in `errors`).
   */
  async function submit<R>(action: (values: UnwrapRef<T>) => Promise<R>): Promise<R | undefined> {
    if (processing.value) return undefined

    processing.value = true
    clearErrors()

    try {
      return await action(structuredClone({ ...values }) as UnwrapRef<T>)
    } catch (error) {
      handleError(error)
      return undefined
    } finally {
      processing.value = false
    }
  }

  return {
    values,
    errors,
    generalError,
    processing,
    hasErrors,
    submit,
    reset,
    setError,
    clearError,
    clearErrors,
  }
}
