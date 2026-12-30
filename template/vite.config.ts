import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { isApiRequest, isAllowedApiRequest, isPaymentReturn, redirectPaymentReturn } from './server-rules.mjs'

export default defineConfig(({ mode }) => {
  // loadEnv with '' prefix loads ALL vars — including non-VITE_ ones.
  // These are only available in this config file (server-side), never in the browser bundle.
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [
      vue(),
      tailwindcss(),
      // Apply the same rules as the production server (see server-rules.mjs):
      // only listed /api endpoints are proxied, and a payment provider's POST
      // return becomes a GET redirect so the SPA can read the status params.
      {
        name: 'server-rules',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const url = req.url ?? '/'
            const method = req.method ?? 'GET'
            if (isApiRequest(url) && !isAllowedApiRequest(method, url)) {
              server.config.logger.warn(`Blocked ${method} ${url} — add it to API_ROUTES in server-rules.mjs to allow it.`)
              res.writeHead(404, { 'Content-Type': 'application/json' })
              res.end(JSON.stringify({ error: 'Not found' }))
              return
            }
            if (method === 'POST' && isPaymentReturn(url)) return redirectPaymentReturn(req, res)
            next()
          })
        },
      },
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    },
    server: {
      port: 5173,
      // Proxy /api/* to Conciar, injecting the secret key server-side.
      // The key is never sent to the browser.
      proxy: env.CONCIAR_API_URL
        ? {
            '/api': {
              target: env.CONCIAR_API_URL,
              changeOrigin: true,
              rewrite: path => path.replace(/^\/api/, ''),
              configure(proxy) {
                proxy.on('proxyReq', proxyReq => {
                  proxyReq.setHeader('X-Api-Key',       env.CONCIAR_API_KEY || '')
                  proxyReq.setHeader('X-Sales-Channel', env.CONCIAR_SALES_CHANNEL_KEY || '')
                })
              },
            },
          }
        : undefined,
    },
  }
})
