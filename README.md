# Kelly Felder — a Piral shell with pilets

[![Checks](https://github.com/HNK-ENG/Kelly-felder-piral-react/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/HNK-ENG/Kelly-felder-piral-react/actions/workflows/checks.yml)
[![E2E](https://github.com/HNK-ENG/Kelly-felder-piral-react/actions/workflows/e2e.yml/badge.svg?branch=main)](https://github.com/HNK-ENG/Kelly-felder-piral-react/actions/workflows/e2e.yml)

The storefront is a [Piral](https://piral.io/) app shell and three
micro frontends, called pilets. The shell has the navbar, the footer and the
error pages. Every other page comes from a pilet:

| Pilet | Pages |
| ----- | ----- |
| `product-pilet` | The landing page, product listings, product details and favourites |
| `cart-pilet` | The shopping bag and the checkout |
| `user-pilet` | Login, registration and the account page |

The shell finds its pilets in a list. In development, its dev server lists the
pilets running on your computer. In production, the list comes from a feed on
[Piral Cloud](https://feed.piral.cloud/), where the pilets are published.

## Running the application

### What you need

- **Node.js 24** and npm.
- **Docker** with Docker Compose, to run the backend and the BFF.
- **The backend**, [HNK-ENG/FLY](https://github.com/HNK-ENG/FLY): a Django
  REST API that serves the categories, products, carts, favourites, accounts
  and orders.

### 1. Start the backend

Clone FLY and follow its README. In short:

```bash
git clone https://github.com/HNK-ENG/FLY.git ~/FLY
cd ~/FLY
cp .env.example .env
./scripts/fly_start.sh    # starts the API and database, runs migrations

# load the sample categories and products
docker compose exec backend python manage.py seed_categories
docker compose exec backend python manage.py seed_products
```

The API then runs at <http://localhost:8000/api/>. In FLY's `.env`, set
`FRONTEND_BASE_URL=http://localhost:5173`. The browser never calls the API
directly (the BFF does, server to server), so FLY needs no CORS entries for
the storefront.

### 2. Start the BFF

The BFF (backend-for-frontend) is a separate project,
[kelly-felder-bff](https://github.com/HNK-ENG/kelly-felder-bff): a
small Node server between the browser and the backend, with a Redis session
store. Both run in Docker:

```bash
git clone https://github.com/HNK-ENG/kelly-felder-bff.git ~/kelly-felder-bff
cd ~/kelly-felder-bff
cp .env.example .env      # then set REDIS_PASSWORD to a long random string
docker compose up -d --build
```

The BFF then runs at <http://localhost:4000>. The browser calls it directly,
so the shell's address must be in the BFF's `ALLOWED_ORIGINS`.
`http://localhost:5173` is there by default.

### 3. Create the `.env` files

After you clone this repository, create a `.env` file in each of the four
apps: `shell/`, `product-pilet/`, `cart-pilet/` and `user-pilet/`.
Create them with these values:

```bash
# shell/.env
VITE_BFF_URL=http://localhost:4000
VITE_FEED_SERVICE_URL=https://feed.piral.cloud/api/v1/pilet/kelly-felder-test
```

```bash
# product-pilet/.env, cart-pilet/.env and user-pilet/.env
VITE_BFF_URL=http://localhost:4000
```

These values are written into the code when an app is built, so restart or
rebuild after you change them. They are visible in the browser: never put a
secret in them.

### 4. Install

```bash
npm run install:all
```

This also builds the shell's emulator package, which the pilets need for their
types and their list of shared libraries. After you change the shell's shared
libraries or its API, run `npm run upgrade:all` to update it in the pilets.

### Run it in development

```bash
npm start
```

This starts the shell and your three local pilets together. Open
<http://localhost:5173/>. Ctrl+C stops them all.

To use the published pilets with the development shell instead:

```bash
cd shell
npm start -- --feed https://feed.piral.cloud/api/v1/pilet/kelly-felder-test
```

### Build and serve the production shell

```bash
cd shell
npm run build
npm run preview
```

Then open <http://localhost:5173/>. This shows the **published** pilets, not
your local ones. The BFF must be running, and it must be on port `4000`,
because that address is built into the published pilets.

## Publishing a pilet

The pilets are published by hand to the feed `kelly-felder-test`. You need an
API key for that feed, which you create on Piral Cloud.

Set the key once per terminal. Run the first line on its own, paste the key and
press Enter:

```bash
read -rs PIRAL_KEY
export PIRAL_KEY
```

Then release the pilet you changed:

```bash
cd cart-pilet
npm run release              # 1.0.0 -> 1.0.1
npm run release -- minor     # 1.0.0 -> 1.1.0
npm run release -- major     # 1.0.0 -> 2.0.0
```

This raises the version, builds the pilet and publishes it. If publishing
fails, the version goes back to what it was. Afterwards, commit the pilet's
`package.json` and `package-lock.json`.

**Release a pilet before you push a change to it.** The end-to-end tests use
the published pilets, so they don't see code that isn't released.

The shell is not published to the feed. It needs no new build when a pilet
changes: it reads the feed each time the page loads.

## Running the tests

The end-to-end tests are in [`e2e/`](e2e/). They use
[Playwright](https://playwright.dev/) with Chromium and test the storefront as
a user sees it: the production shell with the three published pilets, against a
real backend.

### What you need

- Node.js, Docker, and clones of [FLY](https://github.com/HNK-ENG/FLY) and
  of [kelly-felder-bff](https://github.com/HNK-ENG/kelly-felder-bff), as above.
- An internet connection, because the pilets come from Piral Cloud.
- The browser for the tests:

  ```bash
  cd e2e
  npm install
  npx playwright install chromium
  ```

### Run them

```bash
cd e2e
npm test
```

`npm test` runs [`e2e/run.sh`](e2e/run.sh), which does the whole run:

1. checks that the feed has the version in each pilet's `package.json`, and
   stops if a pilet still has to be published
2. stops a shell that is still running on port `5173`
3. starts FLY's test backend on port `8001`, with a fresh database and seeded
   test data
4. starts the BFF's test stack in front of it: the BFF on port `4000` and a
   throwaway Redis with no persistence
5. builds the shell for production, using the committed `shell/.env.e2e`, and
   serves it on port `5173`
6. runs Playwright
7. always cleans up afterwards: stops the shell and removes the test containers

Before you start:

- **Stop your own BFF.** The tests need port `4000`, and `run.sh` stops if it
  is in use:

  ```bash
  (cd ~/kelly-felder-bff && docker compose stop)     # start it again afterwards
  ```

- **Say where FLY and the BFF are** if they are not in `~/FLY` and
  `~/kelly-felder-bff`:

  ```bash
  FLY_DIR=/path/to/FLY BFF_DIR=/path/to/kelly-felder-bff npm test
  ```

To run only some tests, pass arguments to Playwright after `--`:

```bash
npm test -- smoke.spec.ts               # one file
npm test -- -g "logging out"            # tests whose name matches
npm test -- --update-snapshots=all      # rewrite every screenshot
```

The tests run one at a time, because they share one test database.

### Other checks

Run these from the main folder. GitHub runs them too, on every pull request and
every push to `main`:

```bash
npm run typecheck:all
npm run lint:all
npm run format:check:all     # npm run format:all fixes the formatting
```

## What the tests cover

Each test file in [`e2e/tests/`](e2e/tests/) covers one area of the
storefront. The test names are plain sentences, and each test walks through
the steps a user takes, so the files also describe how the storefront
behaves. **To understand a feature, or to check a change, read the matching
test file and follow its steps.**

| File | Covers |
| ---- | ------ |
| [`smoke.spec.ts`](e2e/tests/smoke.spec.ts) | The basics: the shell loads with its navbar, and the test user can log in. |
| [`products.spec.ts`](e2e/tests/products.spec.ts) | The product pilet: the landing page with each category's top sellers, category and subcategory listings, pagination, search, sorting by price, the price filter and the product detail page. |
| [`cart.spec.ts`](e2e/tests/cart.spec.ts) | The full checkout, across the cart, user and product pilets. An existing customer fills the bag as a guest, logs in at checkout and places the order. A new customer registers at checkout and places the order. |
| [`favorite.spec.ts`](e2e/tests/favorite.spec.ts) | Favourites: hearting a product updates the navbar badge and the Favourites page, favourites survive a reload and sync across tabs, and a guest's favourites move to the account at login. |
| [`user.spec.ts`](e2e/tests/user.spec.ts) | The user pilet: login with a login link, broken and unsafe login links, unknown and invalid emails, registration and its validation, the account page with orders, logging out and an invalid session. |
| [`mfe-errors.spec.ts`](e2e/tests/mfe-errors.spec.ts) | What happens when something fails: a pilet that cannot load or crashes breaks only its own part of the page, "Try again" loads it once its server is back, the page keeps working when the navbar crashes, and a wrong address shows "Page not found". |
