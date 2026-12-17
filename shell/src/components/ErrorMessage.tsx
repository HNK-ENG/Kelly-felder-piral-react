import type { ReactNode } from 'react'

type ErrorMessageProps = {
  title: string
  message: string
  action?: ReactNode
}

function ErrorMessage({ title, message, action }: ErrorMessageProps) {
  return (
    <div
      role="alert"
      className="mx-auto max-w-7xl px-4 py-12 text-center sm:px-6 lg:px-8"
    >
      <h2 className="text-foreground font-serif text-xl tracking-wide uppercase">
        {title}
      </h2>
      <p className="text-foreground-muted mt-4 text-sm">{message}</p>
      {action && <div className="mt-4 text-sm">{action}</div>}
    </div>
  )
}

export default ErrorMessage
