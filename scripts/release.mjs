import { execFileSync } from 'node:child_process'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseEnv } from 'node:util'

const bump = process.argv[2] ?? 'patch'
const { PIRAL_KEY } = process.env
const { VITE_FEED_SERVICE_URL: feedUrl } = parseEnv(
  readFileSync(resolve(import.meta.dirname, '../shell/.env.e2e'), 'utf8'),
)

function stop(message) {
  console.error(message)
  process.exit(1)
}

if (!['patch', 'minor', 'major'].includes(bump)) {
  stop('Use: npm run release [-- minor | -- major]')
}
if (!PIRAL_KEY) {
  stop('PIRAL_KEY is not set. Run: read -rs PIRAL_KEY && export PIRAL_KEY')
}

const run = (command, args, env = {}) =>
  execFileSync(command, args, {
    stdio: 'inherit',
    env: { ...process.env, ...env },
  })
const readPackage = () => JSON.parse(readFileSync('package.json', 'utf8'))

const { name } = readPackage()
const before = ['package.json', 'package-lock.json'].map((file) => [
  file,
  readFileSync(file),
])

run('npm', ['version', bump, '--no-git-tag-version'])
const { version } = readPackage()

try {
  rmSync('dist', { recursive: true, force: true })
  run(
    'npx',
    ['pilet', 'publish', '--fresh', '--url', feedUrl, '--mode', 'bearer'],
    { piral_apiKey: PIRAL_KEY },
  )
} catch {
  for (const [file, content] of before) writeFileSync(file, content)
  process.exitCode = 1
  console.error(`${name} ${version} was not published. The version is unchanged.`)
} finally {
  rmSync(`${name}-${version}.tgz`, { force: true })
}

if (!process.exitCode) {
  console.log(`Published ${name} ${version}. Commit package.json and package-lock.json.`)
}
