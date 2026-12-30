import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const CLI = fileURLToPath(new URL('../index.mjs', import.meta.url))
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

function run(t, ...args) {
  const dir = mkdtempSync(join(tmpdir(), 'create-vue-shop-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const res = spawnSync(process.execPath, [CLI, ...args], { cwd: dir, encoding: 'utf8', input: '' })
  return { ...res, dir, env: name => readFileSync(join(dir, name, '.env.local'), 'utf8') }
}

for (const flag of ['--help', '-h']) {
  test(`${flag} prints usage and creates nothing`, t => {
    const res = run(t, 'my-shop', flag)
    assert.equal(res.status, 0)
    assert.match(res.stdout, /Usage:/)
    assert.deepEqual(readdirSync(res.dir), [])
  })
}

for (const flag of ['--version', '-v']) {
  test(`${flag} prints the version and creates nothing`, t => {
    const res = run(t, flag)
    assert.equal(res.stdout.trim(), version)
    assert.deepEqual(readdirSync(res.dir), [])
  })
}

test('an unknown option or missing value fails and creates nothing', t => {
  for (const args of [['shop', '--api-kye', 'x'], ['shop', '--api-key'], ['shop', '--api-key', '--yes']]) {
    const res = run(t, ...args)
    assert.equal(res.status, 1)
    assert.deepEqual(readdirSync(res.dir), [])
  }
})

test('without an API key the shop starts in mock mode', t => {
  const res = run(t, 'my-shop')
  assert.equal(res.status, 0)
  assert.match(res.env('my-shop'), /^VITE_CONCIAR_API_URL=$/m)
  assert.match(res.stdout, /mock mode/)
})

test('with an API key the shop uses the real API', t => {
  const res = run(t, '--yes', 'my-shop', '--name', 'My Shop', '--api-key=k', '--channel', 'c', '--api-url', 'https://api.test')
  const env = res.env('my-shop')
  assert.match(env, /^VITE_CONCIAR_API_URL=https:\/\/api\.test$/m)
  assert.match(env, /^CONCIAR_API_KEY=k$/m)
  assert.match(env, /^CONCIAR_SALES_CHANNEL_KEY=c$/m)
  assert.match(env, /^VITE_SHOP_NAME=My Shop$/m)
  assert.equal(JSON.parse(readFileSync(join(res.dir, 'my-shop/package.json'), 'utf8')).name, 'my-shop')
  assert.ok(existsSync(join(res.dir, 'my-shop/.gitignore')))
})

test('refuses a directory that is not empty', t => {
  const res = run(t, 'my-shop')
  const again = spawnSync(process.execPath, [CLI, 'my-shop'], { cwd: res.dir, encoding: 'utf8', input: '' })
  assert.equal(again.status, 1)
})

test('--currency is written to .env.local, and must be a currency code', t => {
  assert.match(run(t, 'my-shop').env('my-shop'), /^VITE_CURRENCY=EUR$/m)
  assert.match(run(t, 'my-shop', '--currency', 'usd').env('my-shop'), /^VITE_CURRENCY=USD$/m)
  const res = run(t, 'my-shop', '--currency', 'dollars')
  assert.equal(res.status, 1)
  assert.deepEqual(readdirSync(res.dir), [])
})
