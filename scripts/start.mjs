// Starts the shell and every pilet together: `npm start` in this folder.
// Ctrl+C stops them all.
//
// The shell goes first and gets the port in .piralrc, the address the BFF
// allows. A pilet that starts before it would take that port with its own copy
// of the shell.
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { connect } from 'node:net'
import { resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { setTimeout as sleep } from 'node:timers/promises'

const PILETS = ['product-pilet', 'cart-pilet', 'user-pilet']
const root = resolve(import.meta.dirname, '..')
const { port: PORT } = JSON.parse(readFileSync(resolve(root, '.piralrc'), 'utf8'))
const running = new Map()

const portInUse = () =>
  new Promise((done) => {
    const socket = connect(PORT, 'localhost')
    socket.once('connect', () => done(true)).once('error', () => done(false))
    socket.once('connect', () => socket.destroy())
  })

function stop(code) {
  process.exitCode ??= code
  // Each app is its own process group: this also stops what npm started.
  for (const app of running.values()) {
    try {
      process.kill(-app.pid, 'SIGTERM')
    } catch {
      // It has already stopped.
    }
  }
}

function start(name, args = []) {
  const app = spawn('npm', ['start', '--', ...args], {
    cwd: resolve(root, name),
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, FORCE_COLOR: '1' },
  })
  running.set(name, app)
  for (const output of [app.stdout, app.stderr]) {
    createInterface({ input: output }).on('line', (line) =>
      console.log(`[${name}] ${line}`),
    )
  }
  app.on('exit', (code) => {
    running.delete(name)
    console.log(`[${name}] stopped`)
    // The pilets are no use without the shell.
    if (name === 'shell') stop(code ?? 0)
  })
}

if (await portInUse()) {
  console.error(
    `Port ${PORT} is in use. Stop the shell or pilet that is still running, then try again.`,
  )
  process.exit(1)
}

process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))

start('shell', ['--port', String(PORT), '--strict-port'])
while (running.has('shell') && !(await portInUse())) await sleep(200)
if (running.has('shell') && process.exitCode === undefined) {
  PILETS.forEach((name) => start(name))
}
