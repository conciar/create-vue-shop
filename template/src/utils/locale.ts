/** Languages the shop is offered in. Each needs messages in `src/i18n.ts`. */
export const LOCALES = [
  { code: 'en', label: 'English' },
  { code: 'nl', label: 'Nederlands' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
]

/** Used when the visitor's own languages aren't on offer. */
export const DEFAULT_LOCALE = 'en'

/**
 * The visitor's language: what they picked before, else the first of their
 * browser languages we offer, else the default.
 */
export function detectLocale(): string {
  const wanted = [localStorage.getItem('locale') ?? '', ...navigator.languages]
  const codes = wanted.map(tag => tag.toLowerCase().split('-')[0])
  return codes.find(code => LOCALES.some(l => l.code === code)) ?? DEFAULT_LOCALE
}
