import { Link } from 'react-router'
import type { ComponentsState, ErrorComponentsState } from 'piral-core'
import { SwitchErrorInfo } from 'piral-core'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import PageSkeleton from './components/PageSkeleton'
import ErrorMessage from './components/ErrorMessage'

const reloadButton = (
  <button
    type="button"
    onClick={() => window.location.reload()}
    className="text-foreground hover:text-primary-hover cursor-pointer underline"
  >
    Try again
  </button>
)

// Piral renders one of these when something fails. Errors from a pilet's page
// or extension stay inside that page or extension, so the navbar and footer
// keep working.
export const errors: Partial<ErrorComponentsState> = {
  not_found: () => (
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
  ),
  page: ({ pilet }) => (
    <ErrorMessage
      title="Something went wrong"
      message={`This page${pilet ? ` (from ${pilet})` : ''} stopped working. The rest of the site still works.`}
      action={reloadButton}
    />
  ),
  extension: () => (
    <ErrorMessage
      title="This section is unavailable"
      message="This part of the page stopped working. The rest of the site still works."
    />
  ),
  loading: () => (
    <ErrorMessage
      title="We couldn't load the shop"
      message="Please check your connection and try again."
      action={reloadButton}
    />
  ),
  unknown: () => (
    <ErrorMessage
      title="Something went wrong"
      message="An unexpected error occurred."
      action={reloadButton}
    />
  ),
}

export const layout: Partial<ComponentsState> = {
  ErrorInfo: (props) => <SwitchErrorInfo {...props} />,
  LoadingIndicator: () => <PageSkeleton />,
  Layout: ({ children }) => (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  ),
}
