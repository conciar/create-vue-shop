// Storefront display name. Set VITE_SHOP_NAME in .env.local (the scaffolder
// writes it for you); falls back to a neutral placeholder so the template runs
// before it's configured. Used for the logo, footer, loading/maintenance
// screens, and the copyright line.
export const SHOP_NAME = (import.meta.env.VITE_SHOP_NAME as string)?.trim() || 'My Shop'

// ISO code of the currency to shop in, sent to the API with every request. It must
// match the sales channel's prices: Conciar refuses an order in another currency.
export const SHOP_CURRENCY = (import.meta.env.VITE_CURRENCY as string)?.trim().toUpperCase() || 'EUR'

// Optional footer links; the legal pages are linked from the checkout too.
export const SUPPORT_EMAIL = (import.meta.env.VITE_SUPPORT_EMAIL as string)?.trim() || ''
export const TERMS_URL = (import.meta.env.VITE_TERMS_URL as string)?.trim() || ''
export const PRIVACY_URL = (import.meta.env.VITE_PRIVACY_URL as string)?.trim() || ''

// Without an API URL the shop runs on built-in sample data.
export const MOCK_MODE = !import.meta.env.VITE_CONCIAR_API_URL
// The session token a sample-data login gets; no real API accepts it.
export const MOCK_TOKEN = 'sample-data'
