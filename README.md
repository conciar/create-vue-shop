# @conciar/create-vue-shop

Scaffold a **Conciar-compatible headless storefront for Vue** — a clean Vue 3 + Vite + Tailwind + Pinia skeleton wired to the Conciar Connect API, ready to rebrand and ship.

> Framework-scoped on purpose: the storefront is built on Pinia stores, composables, and SFCs. Other frameworks would ship as sibling packages (e.g. `@conciar/create-react-shop`).

```bash
npm create @conciar/vue-shop@latest my-shop
# or: npm create @conciar/vue-shop@latest   (prompts for the directory)
```

Pass `-- --help` to see the options for running without prompts.

You'll be asked for a project name and your Conciar API base URL, Connect API key, and sales-channel key. The CLI scaffolds the app, writes `.env.local`, and prints the next steps:

```bash
cd my-shop
npm install
npm run dev
```

## What you get

A working storefront, domain-neutral out of the box:

- **Catalogue & detail** — product listing with search, filters, pagination; product detail with a generic spec list, tax breakdown, and a compare tray/modal.
- **Cart & checkout** — cart drawer + full cart, coupons (single/stackable), automatic promotion badges & discount lines, PostNL pickup-point & delivery-timeframe pickers, server-validated checkout (out-of-stock / price-drift / expired-coupon handling).
- **Customer accounts** — OTP login, order history & detail, subscription management.
- **i18n** — `en` / `nl` / `fr` / `de` via vue-i18n, all in parity.
- **Conciar core** — the API client (`src/api/conciar.ts` + types), Pinia stores (cart, store config, countries, customer/auth), and composables, decoupled from any specific UI domain.
- **Shared shop logic** — country-aware address formatting (`useAddressFormat`), billing-cycle wording (`utils/billing.ts`), product slugs and images (`utils/slug.ts`, `utils/images.ts`), and cart mapping (`utils/cartProduct.ts`), each in one place rather than per view.

## Configure

`.env.local` (generated for you) holds the connection:

| Variable | Purpose |
| --- | --- |
| `CONCIAR_API_URL` | API base URL — used by the dev proxy and the production server (server-only) |
| `CONCIAR_API_KEY` | Connect API key (server-only, never bundled) |
| `CONCIAR_SALES_CHANNEL_KEY` | Sales-channel key (server-only) |
| `VITE_SHOP_NAME` | Shop display name (logo, footer, copyright, loading screen) |
| `VITE_CONCIAR_API_URL` | Any non-empty value switches off mock mode and enables real API calls |
| `VITE_APP_URL` | Public URL of the shop |
| `VITE_CURRENCY` | ISO code of the currency to shop in (default `EUR`). Must match the sales channel's prices, or Conciar refuses the order |
| `VITE_SUPPORT_EMAIL` | Support address linked in the footer (optional) |
| `VITE_TERMS_URL`, `VITE_PRIVACY_URL` | Legal pages linked in the footer and checkout (optional, but most shops need them) |
| `PORT` | Port the production server listens on (optional, default `3000`) |

No credentials yet? Leave the API key empty when asked and the shop starts in **mock mode** with built-in sample data. To switch to the real API, fill in the three `CONCIAR_*` values and set `VITE_CONCIAR_API_URL` to the API URL.

## Deploy to production

The secret API key is **never** bundled into the browser. In development the Vite proxy injects it; in production a tiny zero-dependency Node server (`server.mjs`) does the same job:

```bash
npm run build      # outputs static assets to ./dist
npm start          # serves ./dist + proxies /api with the secret injected server-side
```

`server.mjs` reads `CONCIAR_API_URL`, `CONCIAR_API_KEY`, and `CONCIAR_SALES_CHANNEL_KEY` from the environment (or `.env.local`), proxies the `/api` endpoints listed in `server-rules.mjs` to Conciar with the credentials attached (any other `/api` path gets a 404, in development too), serves the SPA with history fallback, and converts the payment provider's POST return into a GET redirect. Run it behind your own TLS-terminating reverse proxy (or any Node host) and set the env vars there. Deploy `server-rules.mjs` alongside `server.mjs` and `dist/`. Because the key stays on the server, never move it to a `VITE_`-prefixed variable.

## Rebrand

- **Color:** change `--color-primary` (and `-dark`/`-light`) in `src/assets/main.css` — it flows through every `*-primary` utility.
- **Fonts / copy:** fonts are set in `src/assets/main.css`; UI copy lives in `src/locales/*.ts`.

## Requirements

Node 22.13+, 24 or 26+.

## Other Conciar SDKs & libraries

Looking for clients in other languages or frameworks? See the full list at
[conciar.com/en/developers/sdks-libraries](https://conciar.com/en/developers/sdks-libraries).
