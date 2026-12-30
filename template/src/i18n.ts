import { createI18n } from 'vue-i18n'
import en from '@/locales/en'
import nl from '@/locales/nl'
import fr from '@/locales/fr'
import de from '@/locales/de'
import { DEFAULT_LOCALE, detectLocale } from '@/utils/locale'

export const i18n = createI18n({
  legacy: false,
  locale: detectLocale(),
  fallbackLocale: DEFAULT_LOCALE,
  messages: { en, nl, fr, de },
})
