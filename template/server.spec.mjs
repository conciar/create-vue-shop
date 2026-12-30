// @vitest-environment node
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { spawn } from 'node:child_process'
import { createServer, request } from 'node:http'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Readable } from 'node:stream'
import { isAllowedApiRequest, isPaymentReturn, redirectPaymentReturn, MAX_RETURN_BODY } from './server-rules.mjs'

describe('isAllowedApiRequest', () => {
  it.each([
    ['GET', '/api/store/config'],
    ['GET', '/api/store/products?page=2'],
    ['HEAD', '/api/store/products/12'],
    ['POST', '/api/store/cart/abc-123/payment-methods'],
    ['POST', '/api/store/customer/subscriptions/5/cancel'],
  ])('allows %s %s', (method, url) => {
    expect(isAllowedApiRequest(method, url)).toBe(true)
  })

  it.each([
    ['DELETE', '/api/anything/at/all'],
    ['DELETE', '/api/store/products/12'],
    ['GET', '/api/connect/v1/orders'],
    ['GET', '/api'],
    ['GET', '/apidocs'],
    ['GET', '/api/store/products/../../connect/v1/orders'],
    ['GET', '/api/store/products/..'],
    ['GET', '/api/store/products/%2e%2e'],
    ['GET', '/api/store/products/..%2Forders'],
    ['GET', '/api/store/products/..\\orders'],
    ['GET', '/api//store/config'],
  ])('refuses %s %s', (method, url) => {
    expect(isAllowedApiRequest(method, url)).toBe(false)
  })

  it('covers every endpoint the API client calls', () => {
    const client = readFileSync(fileURLToPath(new URL('./src/api/conciar.ts', import.meta.url)), 'utf8')
    // Each `request<…>('/path', { method: 'POST' … })`, up to the next call.
    const calls = client.split(/\brequest</).slice(1).filter(call => !call.startsWith('T>(path:'))
    const seen = calls.flatMap(call => {
      const path = call.match(/['`](\/[a-z][^'`?]*)/)?.[1]
      if (!path) return []
      const url = path.replace(/\$\{qs[^]*$/, '').replace(/\$\{[^}]+\}/g, 'x')
      return [[call.includes("method: 'POST'") ? 'POST' : 'GET', `/api${url}`]]
    })
    expect(seen.length).toBeGreaterThan(30)
    expect(seen.filter(([method, url]) => !isAllowedApiRequest(method, url))).toEqual([])
  })
})

describe('isPaymentReturn', () => {
  it('accepts only the pages a payment provider returns to', () => {
    expect(isPaymentReturn('/payments/buckaroo/return?x=1')).toBe(true)
    expect(isPaymentReturn('/account/subscriptions/5?mandate=update')).toBe(true)
    expect(isPaymentReturn('//evil.example/payments/x/return')).toBe(false)
    expect(isPaymentReturn('/checkout')).toBe(false)
  })
})

describe('redirectPaymentReturn', () => {
  const redirect = (url, ...chunks) => new Promise(resolve => {
    const req = Object.assign(Readable.from(chunks.map(c => Buffer.from(c)), { objectMode: false }), { url })
    const result = {}
    const res = {
      writeHead(status, headers) { Object.assign(result, { status, headers }); return res },
      end() { resolve(result) },
    }
    redirectPaymentReturn(req, res)
  })

  it('moves the form fields into the query string', async () => {
    const res = await redirect('/payments/x/return', 'status=pa', 'id&key=a%26b')
    expect(res).toMatchObject({ status: 302, headers: { Location: '/payments/x/return?status=paid&key=a%26b' } })
  })

  it('appends to an existing query, and copes with an empty body', async () => {
    expect((await redirect('/payments/x/return?a=1', 'b=2')).headers.Location).toBe('/payments/x/return?a=1&b=2')
    expect((await redirect('/payments/x/return')).headers.Location).toBe('/payments/x/return')
  })

  it('answers 413 once the body is too large', async () => {
    expect((await redirect('/payments/x/return', 'x'.repeat(MAX_RETURN_BODY), 'x', 'x')).status).toBe(413)
  })
})

describe('server.mjs', () => {
  let upstream, child, port
  const received = []

  // Raw http rather than fetch: fetch normalises paths such as //host and /..
  const send = (method, path, body) => new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, method, path }, res => {
      let text = ''
      res.on('data', chunk => { text += chunk })
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }))
    })
    req.on('error', reject)
    req.end(body)
  })
  const listen = server => new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server.address().port)))

  beforeAll(async () => {
    upstream = createServer((req, res) => {
      received.push({ method: req.method, url: req.url, key: req.headers['x-api-key'] })
      res.end('{}')
    })
    const upstreamPort = await listen(upstream)
    const probe = createServer()
    port = await listen(probe)
    await new Promise(resolve => probe.close(resolve))

    child = spawn(process.execPath, [fileURLToPath(new URL('./server.mjs', import.meta.url))], {
      env: { ...process.env, PORT: String(port), CONCIAR_API_URL: `http://127.0.0.1:${upstreamPort}`, CONCIAR_API_KEY: 'test-key' },
    })
    await new Promise((resolve, reject) => {
      child.stdout.once('data', resolve)
      child.once('exit', code => reject(new Error(`server exited with ${code}`)))
    })
  })
  afterAll(() => {
    child?.kill()
    upstream?.close()
  })

  it('forwards a listed endpoint with the key attached', async () => {
    expect((await send('GET', '/api/store/products?page=2')).status).toBe(200)
    expect(received.at(-1)).toEqual({ method: 'GET', url: '/store/products?page=2', key: 'test-key' })
  })

  it('never forwards anything else', async () => {
    const before = received.length
    expect((await send('DELETE', '/api/anything/at/all')).status).toBe(404)
    expect((await send('GET', '/api/store/products/../../connect/v1/orders')).status).toBe(404)
    expect(received).toHaveLength(before)
  })

  it('turns a payment return POST into a GET redirect', async () => {
    const res = await send('POST', '/payments/buckaroo/return?a=1', 'status=paid')
    expect(res.status).toBe(302)
    expect(res.headers.location).toBe('/payments/buckaroo/return?a=1&status=paid')
  })

  it('does not redirect POSTs to other sites or pages', async () => {
    const res = await send('POST', '//evil.example/x', 'a=b')
    expect(res.status).toBe(405)
    expect(res.headers.location).toBeUndefined()
  })

  it('sends security headers with every answer', async () => {
    for (const path of ['/', '/api/store/config', '/api/nope']) {
      expect((await send('GET', path)).headers).toMatchObject({
        'x-content-type-options': 'nosniff', 'x-frame-options': 'SAMEORIGIN', 'referrer-policy': 'strict-origin-when-cross-origin',
      })
    }
  })

  it('rejects an oversized payment return', async () => {
    expect((await send('POST', '/payments/buckaroo/return', 'x'.repeat(MAX_RETURN_BODY + 1))).status).toBe(413)
  })
})
