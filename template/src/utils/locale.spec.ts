import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { detectLocale } from './locale'

const browserPrefers = (...languages: string[]) =>
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages)

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

describe('detectLocale', () => {
  it('prefers the language the visitor picked', () => {
    browserPrefers('fr-FR')
    localStorage.setItem('locale', 'de')
    expect(detectLocale()).toBe('de')
  })

  it('uses the first browser language on offer, ignoring the region', () => {
    browserPrefers('es-ES', 'nl-BE', 'fr')
    expect(detectLocale()).toBe('nl')
  })

  it('falls back to English for unsupported or stale languages', () => {
    browserPrefers('es-ES')
    localStorage.setItem('locale', 'xx')
    expect(detectLocale()).toBe('en')
  })
})
