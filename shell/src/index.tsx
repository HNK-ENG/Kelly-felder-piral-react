import { createRoot } from 'react-dom/client'
import { createInstance, Piral } from 'piral-core'
import { layout, errors } from './layout'

// change to your feed URL here (either using feed.piral.cloud or your own service)
const feedUrl = 'https://feed.piral.cloud/api/v1/pilet/empty'

const instance = createInstance({
  state: {
    components: layout,
    errorComponents: errors,
  },
  plugins: [],
  async requestPilets() {
    const res = await fetch(feedUrl)
    const res_1 = await res.json()
    return res_1.items
  },
})

const root = createRoot(document.querySelector('#app')!)

root.render(<Piral instance={instance} />)
