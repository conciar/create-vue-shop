<template>
  <footer class="bg-charcoal text-white mt-24">
    <div class="max-w-7xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-3 gap-12">
      <div>
        <p class="font-display text-xl font-semibold mb-3">{{ SHOP_NAME }}</p>
        <p class="text-sm text-gray-400 leading-relaxed max-w-xs">
          {{ t('footer.tagline') }}
        </p>
      </div>
      <div class="flex flex-col gap-3 text-sm text-gray-400">
        <h2 class="text-white font-medium mb-1">{{ t('footer.shop') }}</h2>
        <RouterLink to="/products" class="hover:text-white transition-colors">{{ t('footer.products') }}</RouterLink>
        <RouterLink to="/subscriptions" class="hover:text-white transition-colors">{{ t('footer.subscriptions') }}</RouterLink>
      </div>
      <div class="flex flex-col gap-3 text-sm text-gray-400">
        <h2 class="text-white font-medium mb-1">{{ t('footer.account') }}</h2>
        <RouterLink to="/account/orders" class="hover:text-white transition-colors">{{ t('footer.myOrders') }}</RouterLink>
        <RouterLink to="/account/subscriptions" class="hover:text-white transition-colors">{{ t('nav.mySubscriptions') }}</RouterLink>
        <a v-if="SUPPORT_EMAIL" :href="`mailto:${SUPPORT_EMAIL}`" class="hover:text-white transition-colors">{{ t('footer.support') }}</a>
      </div>
    </div>
    <div class="border-t border-white/10 px-6 py-5 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-500">
      <span>{{ t('footer.copyright', { year: new Date().getFullYear(), name: SHOP_NAME }) }}</span>
      <span v-if="TERMS_URL || PRIVACY_URL" class="flex gap-4">
        <a v-if="TERMS_URL" :href="TERMS_URL" class="hover:text-white transition-colors">{{ t('checkout.terms') }}</a>
        <a v-if="PRIVACY_URL" :href="PRIVACY_URL" class="hover:text-white transition-colors">{{ t('checkout.privacy') }}</a>
      </span>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { SHOP_NAME, SUPPORT_EMAIL, TERMS_URL, PRIVACY_URL } from '@/config'

const { t } = useI18n()
</script>
