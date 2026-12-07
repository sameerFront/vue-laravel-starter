import type { AxeMatchers } from 'vitest-axe/matchers'

// vitest-axe 0.1 augments the pre-1.0 global `Vi` namespace, which Vitest 4
// no longer reads; register its matcher on Vitest's current interfaces.
declare module 'vitest' {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-empty-object-type
  interface Assertion<T = any> extends AxeMatchers {}
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface AsymmetricMatchersContaining extends AxeMatchers {}
}
