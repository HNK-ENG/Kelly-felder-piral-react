// Replaced at build time by piral-cli ('development' under `piral debug`).
declare const process: {
  env: {
    NODE_ENV: 'development' | 'production'
  }
}

// Set in shell/.env.
interface ImportMetaEnv {
  readonly VITE_FEED_URL: string
}
