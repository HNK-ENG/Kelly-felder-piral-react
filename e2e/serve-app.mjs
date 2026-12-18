// Builds the shell and every pilet, then serves them from one server for the
// e2e tests. Only run.sh uses this. Each build gets the values from its own
// .env.e2e file. (Piral has no `--mode e2e`, so Vite can't read it by itself.)
//
// The build goes to dist/e2e (run.sh deletes it afterwards):
//   site/index.html, *.js, *.css   the shell
//   site/feed.json                 the list of pilets the shell loads
//   site/product/index.js, ...     product-pilet, and so on

import { execSync } from 'node:child_process'
import { createServer } from 'node:http'
import {
  cpSync,
  existsSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { extname, join, resolve, sep } from 'node:path'
import { parseEnv } from 'node:util'

const root = resolve(import.meta.dirname, '..')
const out = join(root, 'dist/e2e')
const site = join(out, 'site')

const readEnv = (folder) =>
  parseEnv(readFileSync(join(root, folder, '.env.e2e'), 'utf8'))
const { SHELL_PORT: port, VITE_BFF_URL: bffUrl } = readEnv('shell')

// Values in the environment win over the folder's .env file in Vite.
const run = (command, folder) => {
  console.log(`\n> ${command}   (in ${folder})`)
  execSync(command, {
    cwd: join(root, folder),
    env: { ...process.env, ...readEnv(folder) },
    stdio: 'inherit',
  })
}

// Every folder next to the shell that has a pilet.json is a pilet. Each one is
// served from a folder named after it: product-pilet -> /product/.
const pilets = readdirSync(root)
  .filter((name) => existsSync(join(root, name, 'pilet.json')))
  .map((folder) => ({ folder, url: folder.replace(/-pilet$/, '') }))

rmSync(out, { recursive: true, force: true })

// Step 1: build the shell into plain HTML, JavaScript and CSS files. The
// output goes to its own folder, so a running dev server is not affected.
run(
  `npx piral build --type release --target "${join(out, 'shell', 'index.html')}"`,
  'shell',
)
cpSync(join(out, 'shell', 'release'), site, { recursive: true })

// Step 2: build each pilet straight into its own subfolder, like site/user/.
for (const { folder, url } of pilets) {
  run(`npx pilet build --target "${join(site, url, 'index.js')}"`, folder)
}

// Step 3: write feed.json, the list of pilets the shell loads. A built pilet
// starts with a line like: //@pilet v:2(rolluppr_userpilet,{})
// which holds the format version and the name the shell loads it by.
const items = pilets.map(({ folder, url }) => {
  const { name, version } = JSON.parse(
    readFileSync(join(root, folder, 'package.json'), 'utf8'),
  )
  const header = readFileSync(join(site, url, 'index.js'), 'utf8').split(
    '\n',
    1,
  )[0]
  const match = /^\/\/\s*@pilet v:(\d+)\(([^,]+),(.*)\)\s*$/.exec(header)

  if (!match) {
    throw new Error(`${folder}: could not read the pilet header "${header}"`)
  }

  return {
    name,
    version,
    link: `/${url}/index.js`,
    spec: `v${match[1]}`,
    requireRef: match[2],
    dependencies: JSON.parse(match[3]),
  }
})
writeFileSync(join(site, 'feed.json'), JSON.stringify({ items }, null, 2))

console.log(
  `\nBuilt the shell and ${pilets.length} pilet(s): ${items.map((m) => m.name).join(', ')}`,
)

// Step 4: serve the folder.
// - A page address like /30724/user gets index.html, so reloading a page
//   works, as on a real web server. A missing file gets 404.
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
}

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)

  let file = resolve(site, '.' + path)

  if (
    !file.startsWith(site + sep) ||
    !existsSync(file) ||
    statSync(file).isDirectory()
  ) {
    if (extname(path)) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
      res.end(`Not found: ${path}`)
      return
    }

    file = join(site, 'index.html')
  }

  res.writeHead(200, {
    'content-type': types[extname(file)] ?? 'application/octet-stream',
    'cache-control': 'no-store',
  })
  res.end(readFileSync(file))
})
  .on('error', (err) => {
    console.error(err)
    process.exit(1)
  })
  .listen(port, () => {
    console.log(`\nServing the app on http://localhost:${port}`)
    console.log(`The browser calls the BFF on ${bffUrl}`)
  })
