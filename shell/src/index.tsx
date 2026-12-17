import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createInstance, Piral } from 'piral-core'
import { layout, errors } from './layout'
import HomePage from './pages/HomePage'

const instance = createInstance({
  state: {
    components: layout,
    errorComponents: errors,
    // Pages owned by the shell itself. Pilets add their own pages with
    // api.registerPage(); remove '/' here once the product pilet registers it.
    routes: {
      '/': HomePage,
    },
  },
  plugins: [],
  // No pilets exist yet. When they do, fetch them from the feed here, e.g.:
  //   const res = await fetch(feedUrl)
  //   return (await res.json()).items
  async requestPilets() {
    return []
  },
})

createRoot(document.querySelector('#app')!).render(
  <StrictMode>
    <Piral instance={instance} />
  </StrictMode>,
)
