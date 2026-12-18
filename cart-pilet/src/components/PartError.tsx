type PartErrorProps = {
  title: string
  message: string
}

// An error in place of one part of a cart page. The other parts keep working.
export default function PartError({ title, message }: PartErrorProps) {
  return (
    <div
      role="alert"
      className="mx-auto max-w-7xl px-4 py-12 text-center sm:px-6 lg:px-8"
    >
      <h2 className="text-foreground font-serif text-xl tracking-wide uppercase">
        {title}
      </h2>
      <p className="text-foreground-muted mt-4 text-sm">{message}</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="text-foreground hover:text-primary-hover mt-4 cursor-pointer text-sm underline"
      >
        Try again
      </button>
    </div>
  )
}
