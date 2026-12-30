import { describe, it, expect, vi, afterEach } from 'vitest'
import { mountWithPlugins } from '@/test-support/mount'
import AppFooter from './AppFooter.vue'
import { SHOP_NAME } from '@/config'

describe('AppFooter', () => {
  it('renders the shop name and footer links', () => {
    const wrapper = mountWithPlugins(AppFooter)
    expect(wrapper.text()).toContain(SHOP_NAME)
    const hrefs = wrapper.findAll('a').map(a => a.attributes('href'))
    expect(hrefs).toEqual(expect.arrayContaining(['/products', '/subscriptions', '/account/orders']))
  })

  it('renders the current year in the copyright line', () => {
    const wrapper = mountWithPlugins(AppFooter)
    expect(wrapper.text()).toContain(String(new Date().getFullYear()))
  })

  describe('optional links', () => {
    afterEach(() => {
      vi.unstubAllEnvs()
      vi.resetModules()
    })

    it('are left out until configured, and never point at Conciar', () => {
      const hrefs = mountWithPlugins(AppFooter).findAll('a').map(a => a.attributes('href'))
      expect(hrefs.filter(h => !h?.startsWith('/'))).toEqual([])
    })

    it('appear once configured', async () => {
      vi.resetModules()
      vi.stubEnv('VITE_SUPPORT_EMAIL', 'help@shop.test')
      vi.stubEnv('VITE_TERMS_URL', 'https://shop.test/terms')
      vi.stubEnv('VITE_PRIVACY_URL', '/privacy')
      const { mountWithPlugins: mount } = await import('@/test-support/mount')
      const hrefs = mount((await import('./AppFooter.vue')).default).findAll('a').map(a => a.attributes('href'))
      expect(hrefs).toEqual(expect.arrayContaining(['mailto:help@shop.test', 'https://shop.test/terms', '/privacy']))
    })
  })
})
