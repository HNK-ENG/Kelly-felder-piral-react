import { expect, test, type Page } from '@playwright/test'
import { CART_PILET_FILES, USER_PILET_FILES } from './env'

async function takeDown(page: Page, piletFiles: string) {
  await page.route(piletFiles, (route) => route.abort('connectionrefused'))
}

async function bringBack(page: Page, piletFiles: string) {
  await page.unroute(piletFiles)
}

function section(page: Page, mfe: string) {
  return page.locator(`section[data-mfe="${mfe}"]`)
}

async function waitForContent(page: Page) {
  await expect(page.locator('.animate-pulse')).toHaveCount(0)
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0)
  await page.evaluate(() => document.fonts.ready)
}

// The shell's own error, in place of a page whose pilet isn't there.
function pageError(page: Page) {
  return page.getByRole('main').getByRole('alert')
}

// Replaces the code of one of a pilet's pages with a component that throws.
// Pilet chunks are SystemJS modules.
async function crashPage(page: Page, piletFiles: string, name: string) {
  await page.route(piletFiles.replace(/\*\*$/, `${name}.*.js`), (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: 'System.register([], function (e) { return { execute: function () { e("default", function Crash() { throw new Error("Test crash") }) } } })',
    }),
  )
}

test.describe('a pilet that fails', () => {
  test('only breaks its own part of the page', async ({ page }) => {
    await takeDown(page, USER_PILET_FILES)
    await page.goto('/30723/checkout/login')
    await waitForContent(page)

    await expect(page.getByRole('navigation', { name: 'Account' })).toBeVisible()
    await expect(section(page, 'cart').first()).toContainText(
      'Please log in before proceeding to checkout.',
    )
    // The cart pilet says that the user pilet's form is missing.
    const formError = section(page, 'cart').getByRole('alert')
    await expect(formError).toContainText("We couldn't load this form")
    await expect(formError.getByRole('button', { name: 'Try again' })).toBeVisible()
    await expect(section(page, 'user')).toHaveCount(0)
    await expect(section(page, 'product').getByRole('alert')).toHaveCount(0)
    await expect(page.locator('footer')).toBeVisible()

    await expect(page).toHaveScreenshot('mfe-unavailable.png', { fullPage: true })

    await bringBack(page, USER_PILET_FILES)
    await formError.getByRole('button', { name: 'Try again' }).click()
    await expect(
      section(page, 'user').getByLabel('Enter your email address to continue'),
    ).toBeVisible()
    await expect(formError).toHaveCount(0)
  })

  test('loads on Try again once its server is back', async ({ page }) => {
    await takeDown(page, USER_PILET_FILES)
    await page.goto('/30724/login')
    await expect(pageError(page)).toContainText("We couldn't load this page")

    // Try again reloads the page, so wait for that before looking again.
    const reloaded = page.waitForEvent('load')
    await pageError(page).getByRole('button', { name: 'Try again' }).click()
    await reloaded
    await expect(pageError(page)).toContainText("We couldn't load this page")

    await bringBack(page, USER_PILET_FILES)
    await pageError(page).getByRole('button', { name: 'Try again' }).click()
    await expect(
      section(page, 'user').getByLabel('Enter your email address to continue'),
    ).toBeVisible()
    await expect(pageError(page)).toHaveCount(0)
  })

  test('loads on Try again after navigating once its server is back', async ({ page }) => {
    await takeDown(page, USER_PILET_FILES)
    await page.goto('/')
    await waitForContent(page)
    await expect(section(page, 'product')).toBeVisible()

    // Piral loads the pilets once, when the app starts: going to another page
    // doesn't load a missing one, Try again (a reload) does.
    await bringBack(page, USER_PILET_FILES)
    await page
      .getByRole('navigation', { name: 'Account' })
      .getByRole('link', { name: 'Account' })
      .click()
    await expect(pageError(page)).toContainText("We couldn't load this page")

    await pageError(page).getByRole('button', { name: 'Try again' }).click()
    await expect(
      section(page, 'user').getByLabel('Enter your email address to continue'),
    ).toBeVisible()
    await expect(pageError(page)).toHaveCount(0)
  })

  test('that crashes while rendering shows its own message', async ({ page }) => {
    await crashPage(page, CART_PILET_FILES, 'CartPage')
    await page.goto('/30723/cart')

    const cartError = section(page, 'cart').getByRole('alert')
    await expect(cartError).toContainText('Something went wrong with your shopping bag')
    await expect(cartError.getByRole('button', { name: 'Try again' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Account' })).toBeVisible()
    await expect(section(page, 'product').getByRole('alert')).toHaveCount(0)
  })

  test("leaves the other pilets' parts of the page working when it crashes", async ({ page }) => {
    await crashPage(page, CART_PILET_FILES, 'CheckoutLoginPage')
    await page.goto('/30723/checkout/login')

    await expect(section(page, 'cart').getByRole('alert')).toBeVisible()
    await expect(
      section(page, 'user').getByLabel('Enter your email address to continue'),
    ).toBeVisible()
  })

  test("offers Try again when its part of another pilet's page crashes", async ({ page }) => {
    await crashPage(page, USER_PILET_FILES, 'LoginPage')
    await page.goto('/30723/checkout/login')

    await expect(section(page, 'cart')).toContainText('Please log in before proceeding to checkout.')
    await expect(pageError(page)).toContainText('This section is unavailable')
    await expect(pageError(page).getByRole('button', { name: 'Try again' })).toBeVisible()
  })
})

test.describe('the shell', () => {
  test('keeps the page working when the navbar crashes', async ({ page }) => {
    // A name that isn't text makes React throw while it renders the navbar.
    await page.route('**/api/categories/', (route) =>
      route.fulfill({
        json: { count: 1, next: null, previous: null, results: [{ id: 'x', name: {} }] },
        headers: {
          'access-control-allow-origin': new URL(page.url()).origin,
          'access-control-allow-credentials': 'true',
        },
      }),
    )
    const crash = page.waitForEvent('console', (message) =>
      message.text().includes('[shell] The navbar failed.'),
    )
    await page.goto('/30724/login')
    await crash

    await expect(page.getByRole('navigation', { name: 'Account' })).toHaveCount(0)
    await expect(page.getByRole('banner').getByRole('link', { name: 'Kelly Felder' })).toBeVisible()
    await expect(
      section(page, 'user').getByLabel('Enter your email address to continue'),
    ).toBeVisible()
    await expect(page.locator('footer')).toBeVisible()
  })

  test("a wrong address still says the page doesn't exist", async ({ page }) => {
    await page.goto('/no-such-page')
    await expect(pageError(page)).toContainText('Page not found')
  })
})
