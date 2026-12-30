# Changelog

Versions follow [semantic versioning](https://semver.org). Shops you already
scaffolded are yours and don't update by themselves; copy over what you need.

## 1.0.0-rc.1 - 2026-12-30

### Security
- The `/api` proxy forwards only the endpoints listed in `server-rules.mjs`.
- Only the payment return pages accept a POST, which closes an open redirect.
- The production server sends basic security headers.
- Dependencies upgraded; no known vulnerabilities in production packages.

### Changed
- Node 22.13+, 24 or 26+ is required.
- Deployments need `server-rules.mjs` next to `server.mjs` and `dist/`.
- The links to Conciar's merchant portal and support address are gone. Set
  `VITE_SUPPORT_EMAIL`, `VITE_TERMS_URL` and `VITE_PRIVACY_URL` to show your own.
- Visitors start in their browser's language, else English.
- Without an API key the shop starts with sample data.

### Added
- CLI options `--help`, `--version`, `--yes` and `--currency`.
- `VITE_CURRENCY` for shops that don't sell in euros.
- Page titles per page, and a description for product pages.
- Long-lived caching for built assets.
- Login and subscriptions work with sample data.

### Fixed
- Matches the current Conciar API: product images, the guest checkout setting,
  supported countries, saved addresses at checkout, delivery addresses and totals
  on orders, and the number of login attempts left.
- Billing cycles other than monthly and quarterly are shown correctly.
- Text that was only in one language is now translated.

### Removed
- API client calls to endpoints Conciar doesn't offer: `orders.list`, `orders.get`,
  `orders.getStatus`, `paymentMethods.list`, `shippingMethods.list` and
  `discounts.apply`.
