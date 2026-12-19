import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const PILETS = ['product-pilet', 'cart-pilet', 'user-pilet']
const root = resolve(import.meta.dirname, '..')

const response = await fetch(process.argv[2])
if (!response.ok) throw new Error(`The feed answered ${response.status}.`)
const { items } = await response.json()

for (const folder of PILETS) {
  const { name, version } = JSON.parse(
    readFileSync(resolve(root, folder, 'package.json'), 'utf8'),
  )
  const published = items.find((item) => item.name === name)?.version
  if (published === version) {
    console.log(`${name} ${version}`)
  } else {
    console.error(
      `${name}: package.json has ${version}, the feed has ${published ?? 'nothing'}. Publish it first.`,
    )
    process.exitCode = 1
  }
}
