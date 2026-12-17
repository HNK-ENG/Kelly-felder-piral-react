import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createInstance, Piral } from 'piral-core'
import { layout, errors } from './layout'

// In development, the shell's dev server lists the pilets started with
// `pilet debug`. There is no production feed yet: set it here when there is.
const feedUrl =
  process.env.NODE_ENV === 'development' ? '/$pilet-api' : undefined

const instance = createInstance({
  state: {
    components: layout,
    errorComponents: errors,
  },
  plugins: [],
  // Every page, '/' included, comes from a pilet (the product pilet owns '/').
  async requestPilets() {
    if (!feedUrl) return []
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
