import { createRoot } from 'react-dom/client'
import { createInstance, Piral } from 'piral-core'
import { layout, errors } from './layout'

// In development, the shell's dev server lists the pilets started with
// `npm start`. In production, the list comes from VITE_FEED_SERVICE_URL in
// shell/.env, which is written into the bundle when the shell is built.
const feedUrl = !import.meta.env.DEV
  ? import.meta.env.VITE_FEED_SERVICE_URL
  : '/$pilet-api'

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

// No <StrictMode>: in development it runs effects twice, and Piral loads the
// pilets in one. Every extension (like the login form at checkout) would then
// be registered, and shown, twice.
createRoot(document.querySelector('#app')!).render(
  <Piral instance={instance} />,
)
