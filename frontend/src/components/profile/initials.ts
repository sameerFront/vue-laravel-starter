/**
 * Up to two initials from the first and last words of a name ("Jane Q. Doe" → "JD").
 * Same rule as the header's user menu, so both avatars show the same letters.
 */
export function initialsOf(name: string | null | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean)
  const first = words[0]
  if (!first) return ''
  const last = words.length > 1 ? words[words.length - 1] : undefined
  return [first, last]
    .filter((word): word is string => Boolean(word))
    .map((word) => Array.from(word)[0]?.toLocaleUpperCase() ?? '')
    .join('')
}
