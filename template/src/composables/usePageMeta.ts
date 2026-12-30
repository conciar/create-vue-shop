import { ref, watchEffect } from 'vue'
import type { Router } from 'vue-router'
import { SHOP_NAME } from '@/config'

// Set by a page whose title is only known once its data has loaded.
const custom = ref<{ title: string; description?: string | null } | null>(null)

/** Title and describe the current page, e.g. after a product has loaded. */
export function setPageMeta(title: string, description?: string | null) {
  custom.value = { title, description }
}

function plainText(html: string): string {
  const text = new DOMParser().parseFromString(html, 'text/html').body.textContent ?? ''
  const line = text.replace(/\s+/g, ' ').trim()
  return line.length > 160 ? `${line.slice(0, 159).trimEnd()}…` : line
}

/**
 * Keep the tab title and meta description in step with the page: what the page
 * set itself, else its route's `meta.titleKey`, else just the shop name.
 */
export function installPageMeta(router: Router, t: (key: string) => string) {
  router.afterEach((to, from) => {
    if (to.path !== from.path) custom.value = null
  })

  watchEffect(() => {
    const key = router.currentRoute.value.meta.titleKey as string | undefined
    const title = custom.value?.title ?? (key && t(key))
    document.title = title ? `${title} – ${SHOP_NAME}` : SHOP_NAME

    const description = custom.value?.description ? plainText(custom.value.description) : ''
    let tag = document.head.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (description) {
      if (!tag) {
        tag = document.createElement('meta')
        tag.name = 'description'
        document.head.append(tag)
      }
      tag.content = description
    } else tag?.remove()
  })
}
