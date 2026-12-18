// Starts the dev server of the shell or a pilet, with /api forwarded to the
// BFF. The address is BFF_URL in that folder's .env file; a BFF_URL set in the
// command itself wins.
//
// Usage (from the shell folder or a pilet folder): npm start
// Extra arguments go to Piral: npm start -- --port 1300
//
// Piral's dev server only takes its forwarding rules from a JSON file, which
// can't read env variables, so this writes that file before each start.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const cli = existsSync('pilet.json') ? 'pilet' : 'piral'
const krasrc = 'node_modules/.cache/kelly-felder/krasrc.json'

if (existsSync('.env')) process.loadEnvFile('.env')

if (!process.env.BFF_URL) {
  console.error('BFF_URL is not set. Run: cp .env.example .env')
  process.exit(1)
}

const bffUrl = process.env.BFF_URL.replace(/\/+$/, '')
mkdirSync(dirname(krasrc), { recursive: true })
writeFileSync(
  krasrc,
  JSON.stringify({ map: { '/api': `${bffUrl}/api` } }, null, 2),
)

const server = spawn(
  process.execPath,
  [
    `node_modules/piral-cli/lib/${cli}-cli.js`,
    'debug',
    '--krasrc',
    krasrc,
    ...process.argv.slice(2),
  ],
  { stdio: 'inherit' },
)

// Ctrl+C reaches Piral too: wait for it to stop by itself.
process.on('SIGINT', () => {})
process.on('SIGTERM', () => server.kill('SIGTERM'))
server.on('exit', (code) => process.exit(code ?? 1))
