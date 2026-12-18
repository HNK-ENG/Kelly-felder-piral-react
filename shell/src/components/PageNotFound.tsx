import { emptyApp } from 'piral-base'
import { useGlobalState } from 'piral-core'
import { Link } from 'react-router'
import ErrorMessage from './ErrorMessage'
import ReloadButton from './ReloadButton'

// Shown for an address no pilet has registered. A pilet that couldn't be
// loaded registers nothing (Piral puts an empty app in its place), so the page
// may well exist: then this says so and offers to try again.
export default function PageNotFound() {
  const piletMissing = useGlobalState((state) =>
    state.modules.some(
      (pilet) => 'setup' in pilet && pilet.setup === emptyApp.setup,
    ),
  )

  if (piletMissing) {
    return (
      <ErrorMessage
        title="We couldn't load this page"
        message="Part of the shop is temporarily unavailable. The rest of the site still works."
        action={<ReloadButton />}
      />
    )
  }

  return (
    <ErrorMessage
      title="Page not found"
      message="We couldn't find the page you were looking for."
      action={
        <Link
          to="/"
          className="text-foreground hover:text-primary-hover underline"
        >
          Back to the home page
        </Link>
      }
    />
  )
}
