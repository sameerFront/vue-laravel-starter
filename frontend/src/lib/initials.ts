/**
 * Up to two initials for an avatar: the first letter of the first and last words
 * of a name ("Jane Q. Doe" → "JD", "سارة أحمد" → "سأ", "Omar" → "O").
 *
 * Works per code point (not UTF-16 unit), so letters outside the BMP aren't split;
 * scripts without case (Arabic) are returned as-is. Empty or blank names give ''.
 */
export function initials(name: string | null | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean)
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words
  return picked.map((word) => Array.from(word ?? '')[0]?.toLocaleUpperCase() ?? '').join('')
}
