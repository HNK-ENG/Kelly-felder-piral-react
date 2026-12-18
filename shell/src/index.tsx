import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createInstance, Piral } from 'piral-core'
import { layout, errors } from './layout'

// In development, the shell's dev server lists the pilets started with
// `npm start`. In production, the list comes from VITE_FEED_URL in shell/.env,
// which is written into the bundle when the shell is built.
const feedUrl =
  process.env.NODE_ENV === 'development'
    ? '/$pilet-api'
    : import.meta.env.VITE_FEED_SERVICE_URL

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
