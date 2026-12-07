/**
 * Returns `value` if it's a safe in-app path to redirect to after login, else `fallback`.
 * Blocks open redirects such as `https://evil.test`, `//evil.test` or `/\evil.test`.
 */
export function safeRedirect(value: unknown, fallback = '/'): string {
  if (typeof value !== 'string') return fallback
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback

  return value
}
