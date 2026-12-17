// Placeholder for "/". Once the product pilet exists, it registers its product
// page here (api.registerPage('/', ...)) and this page is removed from the
// shell's routes in index.tsx.
function HomePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-24 text-center sm:px-6 lg:px-8">
      <h1 className="text-foreground font-serif text-3xl tracking-wide uppercase">
        Welcome to Kelly Felder
      </h1>
      <p className="text-foreground-muted mx-auto mt-6 max-w-xl text-sm">
        The product catalogue will appear here once the product pilet is
        connected. Until then, this is sample content rendered by the shell.
      </p>
    </div>
  )
}

export default HomePage
