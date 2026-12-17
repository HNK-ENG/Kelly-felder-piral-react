export const API_URL = process.env.E2E_API_URL ?? 'http://localhost:8001'
export const E2E_USER_EMAIL = 'e2e-user@example.com'

// Each pilet is served from its own folder next to the shell (see
// scripts/preview-production.mjs), on the same server. These are URL patterns
// for page.route(), matching every file of that pilet.
export const CART_PILET_FILES = '**/cart/**'
export const USER_PILET_FILES = '**/user/**'
