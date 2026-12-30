#!/usr/bin/env node
// @conciar/create-vue-shop — scaffold a Conciar-compatible Vue storefront.
// Zero runtime dependencies (Node built-ins only).
//
// Interactive:    npm create @conciar/vue-shop my-shop
// Non-interactive: create-vue-shop my-shop --api-url https://api.conciar.com \
//                    --api-key KEY --channel CH --name "My Shop"
//
// Without an API key the shop starts in mock mode, on built-in sample data.
import {
  existsSync, mkdirSync, readdirSync, statSync,
  copyFileSync, renameSync, readFileSync, writeFileSync,
} from 'node:fs'
import { join, resolve, basename, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createInterface } from 'node:readline/promises'
import { stdin as input, stdout as output, argv, exit, cwd } from 'node:process'

const HERE = dirname(fileURLToPath(import.meta.url))
const TEMPLATE_DIR = join(HERE, 'template')
// Never copy these from the template into a generated project.
const SKIP = new Set(['node_modules', 'dist', 'coverage', '.git', '.env', '.env.local', '.DS_Store'])

const c = {
  reset: '\x1b[0m', bold: '\x1b[1m', dim: '\x1b[2m',
  cyan: '\x1b[36m', green: '\x1b[32m', red: '\x1b[31m', yellow: '\x1b[33m',
}
const HELP = `
  Usage: npm create @conciar/vue-shop@latest [directory] [-- options]

  Options:
    --name <name>       Shop name (default: the directory name)
    --api-url <url>     Conciar API base URL (default: https://api.conciar.com)
    --api-key <key>     Conciar Connect API key (omit to start with sample data)
    --channel <key>     Conciar sales channel key
    --currency <code>   Currency the sales channel sells in (default: EUR)
    -y, --yes           Don't prompt; use the options and defaults
    -h, --help          Show this help
    -v, --version       Show the version
`
const VALUE_FLAGS = new Set(['name', 'api-url', 'api-key', 'channel', 'currency'])
const BOOLEAN_FLAGS = new Set(['yes', 'help', 'version'])
const SHORT_FLAGS = { '-y': '--yes', '-h': '--help', '-v': '--version' }

const b = (s) => `${c.bold}${s}${c.reset}`

// Tiny arg parser: positional args + `--flag value` / `--flag=value` / `--bool`.
// Unknown flags are errors, so a typo never silently scaffolds the wrong thing.
function parseArgs(args) {
  const out = { _: [] }
  for (let i = 0; i < args.length; i++) {
    const a = SHORT_FLAGS[args[i]] ?? args[i]
    if (!a.startsWith('-')) { out._.push(a); continue }

    const [, key, value] = a.match(/^--([^=]+)(?:=([^]*))?$/) ?? []
    if (BOOLEAN_FLAGS.has(key) && value === undefined) out[key] = true
    else if (VALUE_FLAGS.has(key)) {
      const next = value ?? args[++i]
      if (next === undefined || (value === undefined && next.startsWith('--'))) throw new Error(`--${key} needs a value.`)
      out[key] = next
    } else throw new Error(`Unknown option: ${a} (see --help)`)
  }
  return out
}

function copyDir(src, dest) {
  mkdirSync(dest, { recursive: true })
  for (const entry of readdirSync(src)) {
    if (SKIP.has(entry)) continue
    const s = join(src, entry)
    const d = join(dest, entry)
    if (statSync(s).isDirectory()) copyDir(s, d)
    else copyFileSync(s, d)
  }
}

// Coerce a project name into a valid npm package name.
function toPackageName(name) {
  const slug = String(name).trim().toLowerCase().replace(/[^a-z0-9-~._]+/g, '-').replace(/^-+|-+$/g, '')
  return slug || 'conciar-shop'
}

async function main() {
  let args
  try {
    args = parseArgs(argv.slice(2))
  } catch (err) {
    console.error(`${c.red}✖ ${err.message}${c.reset}`)
    exit(1)
  }
  if (args.help) { console.log(HELP); return }
  if (args.version) {
    console.log(JSON.parse(readFileSync(join(HERE, 'package.json'), 'utf8')).version)
    return
  }

  console.log(`\n  ${b('Create a Conciar shop')} ${c.dim}(@conciar/create-vue-shop)${c.reset}\n`)

  if (!existsSync(TEMPLATE_DIR)) {
    console.error(`${c.red}✖ Template not found at ${TEMPLATE_DIR}${c.reset}`)
    exit(1)
  }

  // Prompt only on a real TTY; otherwise (CI / piped) take flags or defaults.
  const interactive = Boolean(input.isTTY) && !args.yes
  const rl = interactive ? createInterface({ input, output }) : null

  const ask = async (label, def) => {
    if (!rl) return def ?? ''
    const hint = def ? ` ${c.dim}(${def})${c.reset}` : ''
    const answer = (await rl.question(`  ${label}${hint}: `)).trim()
    return answer || def || ''
  }
  // Use a flag if supplied, else prompt/default.
  const field = async (flag, label, def) =>
    args[flag] ?? ask(label, def)

  try {
    const target = args._[0] || (await ask('Project directory', 'my-conciar-shop')) || 'my-conciar-shop'
    const dest = resolve(cwd(), target)

    if (existsSync(dest) && readdirSync(dest).length > 0) {
      throw new Error(`${dest} already exists and is not empty.`)
    }

    const projectName = await field('name', 'Project name', basename(dest))
    const apiUrl = await field('api-url', 'Conciar API base URL', 'https://api.conciar.com')
    const apiKey = await field('api-key', 'Conciar Connect API key (empty = sample data)', '')
    const channelKey = await field('channel', 'Conciar sales channel key', '')
    const currency = (await field('currency', 'Currency the shop sells in', 'EUR')).trim().toUpperCase()
    if (!/^[A-Z]{3}$/.test(currency)) throw new Error(`Not a currency code: ${currency} (use one like EUR)`)
    rl?.close()

    console.log(`\n  ${c.cyan}Scaffolding into ${dest}…${c.reset}`)
    copyDir(TEMPLATE_DIR, dest)

    // npm strips real .gitignore from published packages, so it ships as _gitignore.
    const shippedIgnore = join(dest, '_gitignore')
    if (existsSync(shippedIgnore)) renameSync(shippedIgnore, join(dest, '.gitignore'))

    // Set the package name.
    const pkgPath = join(dest, 'package.json')
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
    pkg.name = toPackageName(projectName)
    writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n')

    // Write .env.local with the answers (gitignored — safe for the API key).
    const env = [
      '# Generated by @conciar/create-vue-shop',
      '# Server-only (read by the dev proxy and server.mjs; never bundled into the browser):',
      `CONCIAR_API_URL=${apiUrl}`,
      `CONCIAR_API_KEY=${apiKey}`,
      `CONCIAR_SALES_CHANNEL_KEY=${channelKey}`,
      '',
      '# Browser-safe (VITE_ prefix). Leave VITE_CONCIAR_API_URL empty for mock mode (sample',
      '# data); set it to the API URL to use the real API with the credentials above.',
      `VITE_SHOP_NAME=${projectName}`,
      `VITE_CONCIAR_API_URL=${apiKey ? apiUrl : ''}`,
      'VITE_APP_URL=http://localhost:5173',
      '# Must match the currency of your sales channel, or orders are refused.',
      `VITE_CURRENCY=${currency}`,
      '# Optional: shown in the footer, and the legal pages in the checkout, when set.',
      'VITE_SUPPORT_EMAIL=',
      'VITE_TERMS_URL=',
      'VITE_PRIVACY_URL=',
      '',
    ].join('\n')
    writeFileSync(join(dest, '.env.local'), env)

    const rel = /^[./]/.test(target) ? target : `./${target}`
    console.log(`\n  ${c.green}✓ Done!${c.reset} Your Conciar shop is ready.\n`)
    if (!apiKey) {
      console.log(`  ${c.yellow}! No API key, so the shop starts in mock mode with sample data.${c.reset}`)
      console.log(`  ${c.yellow}  To go live, set CONCIAR_API_KEY, CONCIAR_SALES_CHANNEL_KEY and VITE_CONCIAR_API_URL in ${rel}/.env.local${c.reset}\n`)
    }
    console.log('  Next steps:\n')
    console.log(`    ${b(`cd ${rel}`)}`)
    console.log(`    ${b('npm install')}`)
    console.log(`    ${b('npm run dev')}\n`)
    console.log(`  ${c.dim}Edit .env.local to point at your Conciar instance; tweak --color-primary in src/assets/main.css to rebrand.${c.reset}\n`)
  } catch (err) {
    rl?.close()
    console.error(`\n${c.red}✖ ${err?.message ?? err}${c.reset}\n`)
    exit(1)
  }
}

main()
