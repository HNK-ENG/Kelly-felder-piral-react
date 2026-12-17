// Builds the shell and every pilet for production, puts them in one folder,
// and serves that folder the way a static web server would, so you can try the
// app like it runs in production.
//
// Usage (from the kelly-felder folder):
//   npm run preview                build everything, then serve on port 8080
//   npm run preview -- --no-build  serve the last build again
//   PORT=9000 npm run preview      use another port
//   BFF_URL=http://localhost:4001 npm run preview   use another BFF
//   PREVIEW_DIR=dist/e2e npm run preview           build into another folder
//
// The output (dist/production-preview/site) looks like this:
//   index.html, *.js, *.css   the shell
//   feed.json                 the list of pilets the shell loads
//   product/index.js, ...     product-pilet
//   cart/index.js, ...        cart-pilet
//   user/index.js, ...        user-pilet

import { execSync } from 'node:child_process'
import { createServer, request } from 'node:http'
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

const root = resolve(import.meta.dirname, '..')
// The e2e tests build into their own folder (PREVIEW_DIR=dist/e2e), so they
// never replace a build that `npm run preview -- --no-build` is serving.
const out = resolve(root, process.env.PREVIEW_DIR || 'dist/production-preview')
const site = join(out, 'site')
const port = Number(process.env.PORT) || 8080
const bffUrl = process.env.BFF_URL || 'http://localhost:4000'
const skipBuild = process.argv.includes('--no-build')

const run = (command, cwd) => {
  console.log(`\n> ${command}   (in ${cwd.replace(root + sep, '')})`)
  execSync(command, { cwd, stdio: 'inherit' })
}

// Every folder next to the shell that has a pilet.json is a pilet. Each one is
// served from a folder named after it: product-pilet -> /product/.
const pilets = readdirSync(root)
  .filter((name) => existsSync(join(root, name, 'pilet.json')))
  .map((folder) => ({ folder, url: folder.replace(/-pilet$/, '') }))

if (!skipBuild) {
  rmSync(out, { recursive: true, force: true })

  // Step 1: build the shell into plain HTML, JavaScript and CSS files. The
  // output goes to its own folder, so a running dev server is not affected.
  run(
    `npx piral build --type release --target "${join(out, 'shell', 'index.html')}"`,
    join(root, 'shell'),
  )
  cpSync(join(out, 'shell', 'release'), site, { recursive: true })

  // Step 2: build each pilet straight into its own subfolder, like site/user/.
  for (const { folder, url } of pilets) {
    run(
      `npx pilet build --target "${join(site, url, 'index.js')}"`,
      join(root, folder),
    )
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
} else if (!existsSync(site)) {
  throw new Error('There is no build yet. Run without --no-build first.')
}

// Step 4: serve the folder.
// - /api/... is forwarded to the BFF, like the dev servers do.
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

function forwardToBff(req, res) {
  const target = new URL(req.url, bffUrl)
  const forwarded = request(
    target,
    {
      method: req.method,
      headers: {
        ...req.headers,
        'x-forwarded-for': req.socket.remoteAddress,
        'x-forwarded-host': req.headers.host,
        'x-forwarded-proto': 'http',
      },
    },
    (bffRes) => {
      res.writeHead(bffRes.statusCode, bffRes.headers)
      bffRes.pipe(res)
    },
  )
  forwarded.on('error', () => {
    res.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' })
    res.end(`The BFF at ${bffUrl} is not reachable.`)
  })
  req.pipe(forwarded)
}

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)

  if (path === '/api' || path.startsWith('/api/')) {
    forwardToBff(req, res)
    return
  }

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
    console.error(
      err.code === 'EADDRINUSE'
        ? `Port ${port} is in use. Try: PORT=9000 npm run preview`
        : err,
    )
    process.exit(1)
  })
  .listen(port, () => {
    console.log(
      `\nProduction preview: http://localhost:${port}  (Ctrl+C to stop)`,
    )
    console.log(`Forwarding /api to ${bffUrl}`)
  })
