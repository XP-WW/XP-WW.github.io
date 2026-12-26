export const captionLimit = 100

export function normalizeCaption(text) {
  return Array.from(text.replace(/\s+/gu, ' ').trim()).slice(0, captionLimit).join('')
}
