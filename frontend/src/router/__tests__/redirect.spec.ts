import { describe, expect, it } from 'vitest'

import { safeRedirect } from '../redirect'

describe('safeRedirect', () => {
  it.each(['/', '/app/users?page=2', '/profile#avatar'])('keeps in-app path %s', (path) => {
    expect(safeRedirect(path)).toBe(path)
  })

  it.each([
    'https://evil.test',
    '//evil.test',
    '/\\evil.test',
    'javascript:alert(1)',
    'app/users',
    '',
    undefined,
    ['/a'],
  ])('rejects %s', (value) => {
    expect(safeRedirect(value)).toBe('/')
  })

  it('uses the given fallback', () => {
    expect(safeRedirect('https://evil.test', '/dashboard')).toBe('/dashboard')
  })
})
