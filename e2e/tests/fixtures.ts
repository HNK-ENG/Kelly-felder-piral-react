import { test as base } from '@playwright/test'

const FEED_URL = process.env.VITE_FEED_SERVICE_URL

export const test = base.extend<{ useFeed: void }, { feed: string | null }>({
  feed: [
    async ({}, use) => {
      if (!FEED_URL) return use(null)
      const response = await fetch(FEED_URL)
      if (!response.ok) throw new Error(`The feed answered ${response.status}.`)
      await use(await response.text())
    },
    { scope: 'worker' },
  ],
  useFeed: [
    async ({ context, feed }, use) => {
      if (FEED_URL && feed) {
        await context.route(FEED_URL, (route) =>
          route.fulfill({
            contentType: 'application/json',
            headers: { 'access-control-allow-origin': '*' },
            body: feed,
          }),
        )
      }
      await use()
    },
    { auto: true },
  ],
})
