/**
 * Client-side mirror of the backend's UpdateAvatarRequest (image, jpg/jpeg/png/webp,
 * max 2048 KB). Only a quick pre-check: the server stays the source of truth.
 */
export const AVATAR_MAX_KILOBYTES = 2048
export const AVATAR_MAX_BYTES = AVATAR_MAX_KILOBYTES * 1024
export const AVATAR_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const AVATAR_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'] as const

/** Value for the file input's `accept` attribute. */
export const AVATAR_ACCEPT = [
  ...AVATAR_MIME_TYPES,
  ...AVATAR_EXTENSIONS.map((extension) => `.${extension}`),
].join(',')

export type AvatarProblem = 'type' | 'size'

/** Returns why `file` would be rejected, or null when it looks acceptable. */
export function checkAvatarFile(file: File): AvatarProblem | null {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
  const typeOk = file.type
    ? (AVATAR_MIME_TYPES as readonly string[]).includes(file.type)
    : (AVATAR_EXTENSIONS as readonly string[]).includes(extension)
  if (!typeOk) return 'type'
  if (file.size > AVATAR_MAX_BYTES) return 'size'
  return null
}
