const LAYOUT_WHITESPACE = /[ \t\v\f\r\n\u2028\u2029]*[\t\v\f\r\n\u2028\u2029]+[ \t\v\f\r\n\u2028\u2029]*/g
const NON_PRINTABLE_CONTROLS = /[\u0000-\u0008\u000e-\u001f\u007f-\u009f]/g
const INVISIBLE_FORMATTING = /[\u200b\u200c\u200e\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g

function normalizeMarqueeInput(raw: string): string {
  return raw
    .replace(NON_PRINTABLE_CONTROLS, '')
    .replace(INVISIBLE_FORMATTING, '')
    .replace(LAYOUT_WHITESPACE, ' ')
}

export function sanitizeLiveInput(raw: string): string {
  return normalizeMarqueeInput(raw)
}

export function sanitizeMarqueeText(raw: string): string {
  return normalizeMarqueeInput(raw).trim()
}
