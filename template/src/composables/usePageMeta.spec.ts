import { describe, it, expect } from 'vitest'
import { nextTick } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { SHOP_NAME } from '@/config'
import { installPageMeta, setPageMeta } from './usePageMeta'

const description = () => document.head.querySelector<HTMLMetaElement>('meta[name="description"]')?.content

describe('page titles', () => {
  it('follow the route, or the page once it has named itself', async () => {
    const component = { template: '<div/>' }
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', component },
        { path: '/cart', component, meta: { titleKey: 'cart.title' } },
        { path: '/product', component },
      ],
    })
    installPageMeta(router, key => `t:${key}`)
    await router.push('/')
    await nextTick()
    expect(document.title).toBe(SHOP_NAME)

    await router.push('/cart')
    await nextTick()
    expect(document.title).toBe(`t:cart.title – ${SHOP_NAME}`)

    await router.push('/product')
    setPageMeta('Red shoe', `<p>Very\n  red</p>${' and red'.repeat(40)}`)
    await nextTick()
    expect(document.title).toBe(`Red shoe – ${SHOP_NAME}`)
    expect(description()).toMatch(/^Very red and red.*…$/)
    expect(description()!.length).toBeLessThanOrEqual(160)

    await router.push('/product?tab=2') // same page
    await nextTick()
    expect(document.title).toBe(`Red shoe – ${SHOP_NAME}`)

    setPageMeta('Blue shoe', 'Blue') // replaces the tag rather than adding one
    await nextTick()
    expect(description()).toBe('Blue')

    await router.push('/')
    await nextTick()
    expect(document.title).toBe(SHOP_NAME)
    expect(description()).toBeUndefined()
  })
})
