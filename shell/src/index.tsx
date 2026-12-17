import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createInstance, Piral } from 'piral-core'
import { layout, errors } from './layout'

// In development, the shell's dev server lists the pilets started with
// `pilet debug`. In production, the pilet list is a static feed.json served
// next to the shell (see scripts/preview-production.mjs). Point this at a feed
// service instead if you use one later.
const feedUrl =
  process.env.NODE_ENV === 'development' ? '/$pilet-api' : '/feed.json'

const instance = createInstance({
  state: {
    components: layout,
    errorComponents: errors,
  },
  plugins: [],
  // Every page, '/' included, comes from a pilet (the product pilet owns '/').
  async requestPilets() {
    const res = await fetch(feedUrl)
    const data: unknown = await res.json()
    return Array.isArray(data) ? data : (data as { items: [] }).items
  },
})

createRoot(document.querySelector('#app')!).render(
  <StrictMode>
    <Piral instance={instance} />
  </StrictMode>,
)
