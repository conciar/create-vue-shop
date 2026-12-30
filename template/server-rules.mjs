// What the server side of the storefront will do with a request.
//
// Shared by server.mjs (production) and vite.config.ts (dev), so an endpoint
// that works in `npm run dev` also works after deploying.
//
// The /api proxy attaches your secret API key to everything it forwards, so it
// forwards only what is listed here. If you call a new Conciar endpoint from
// src/api/conciar.ts, add it to API_ROUTES. Expose only endpoints that are safe
// for any anonymous visitor to call.

// `:param` matches exactly one path segment.
const API_ROUTES = [
  ['GET', '/countries'],
  ['GET', '/payment-methods'],
  ['GET', '/shipping-methods'],
  ['POST', '/discount-codes/validate'],

  ['POST', '/auth/otp/request'],
  ['POST', '/auth/otp/verify'],
  ['POST', '/auth/otp/resend'],

  ['GET', '/store/config'],
  ['GET', '/store/categories'],
  ['GET', '/store/products'],
  ['GET', '/store/products/filters'],
  ['GET', '/store/products/:id'],
  ['GET', '/store/payment-methods'],
  ['GET', '/store/shipping/locations'],
  ['GET', '/store/shipping/delivery-options'],

  ['POST', '/store/cart/init'],
  ['POST', '/store/cart/sync'],
  ['GET', '/store/cart/:token'],
  ['GET', '/store/cart/:token/checkout-check'],
  ['POST', '/store/cart/:token/shipping-methods'],
  ['POST', '/store/cart/:token/payment-methods'],

  ['POST', '/store/orders'],
  ['GET', '/store/orders/:reference'],
  ['GET', '/store/payment/:key/status'],

  ['GET', '/store/customer/orders'],
  ['GET', '/store/customer/orders/:reference'],
  ['GET', '/store/customer/subscriptions'],
  ['GET', '/store/customer/subscriptions/:id'],
  ['GET', '/store/customer/subscriptions/:id/swap-options'],
  ['POST', '/store/customer/subscriptions/:id/skip'],
  ['POST', '/store/customer/subscriptions/:id/unskip'],
  ['POST', '/store/customer/subscriptions/:id/pause'],
  ['POST', '/store/customer/subscriptions/:id/resume'],
  ['POST', '/store/customer/subscriptions/:id/cancel'],
  ['POST', '/store/customer/subscriptions/:id/swap'],
  ['POST', '/store/customer/subscriptions/:id/payment-method'],
  ['POST', '/store/customer/subscriptions/:id/shipping'],
  ['POST', '/store/customer/subscriptions/:id/shipping-methods'],
]

// Pages a payment provider sends the customer back to, sometimes with a POST.
const PAYMENT_RETURN_ROUTES = [
  '/payments/:psp/return',
  '/account/subscriptions/:id', // after changing a subscription's payment method
]

// Largest payment-return form we'll read, in bytes.
export const MAX_RETURN_BODY = 64 * 1024

function toPattern(route) {
  return new RegExp(`^${route.replace(/:\w+/g, '[^/]+')}$`)
}

const apiRoutes = API_ROUTES.map(([method, route]) => ({ method, pattern: toPattern(route) }))
const returnRoutes = PAYMENT_RETURN_ROUTES.map(toPattern)

// The path without its query, or null when it could mean something different to
// the upstream than it does here (dot segments, encoded separators, backslashes).
function safePath(url) {
  const path = url.split(/[?#]/)[0]
  if (/\\|%2e|%2f|%5c/i.test(path)) return null
  if (path.split('/').some(segment => segment === '.' || segment === '..')) return null
  return path
}

/** Is this an /api request at all? Matches on a boundary, so /apidocs is not. */
export function isApiRequest(url) {
  return /^\/api(\/|\?|$)/.test(url)
}

/** May this request be forwarded to Conciar with the secret key attached? */
export function isAllowedApiRequest(method, url) {
  const path = safePath(url)
  if (path === null || !path.startsWith('/api/')) return false
  const route = path.slice('/api'.length)
  // HEAD is GET without the body.
  const wanted = method === 'HEAD' ? 'GET' : method
  return apiRoutes.some(r => r.method === wanted && r.pattern.test(route))
}

/** Is this one of the pages a payment provider may POST back to? */
export function isPaymentReturn(url) {
  const path = safePath(url)
  return path !== null && returnRoutes.some(pattern => pattern.test(path))
}

/** Answer a payment provider's POST with a GET redirect the SPA can read. */
export function redirectPaymentReturn(req, res) {
  const chunks = []
  let size = 0
  let tooLarge = false
  req.on('data', chunk => {
    if (tooLarge) return
    size += chunk.length
    if (size > MAX_RETURN_BODY) {
      tooLarge = true
      res.writeHead(413, { Connection: 'close' }).end('Payload too large')
      return
    }
    chunks.push(chunk)
  })
  req.on('end', () => {
    if (tooLarge) return
    const qs = new URLSearchParams(Buffer.concat(chunks).toString('utf8')).toString()
    const separator = req.url.includes('?') ? '&' : '?'
    res.writeHead(302, { Location: qs ? `${req.url}${separator}${qs}` : req.url }).end()
  })
}
