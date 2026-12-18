import type { ComponentsState, ErrorComponentsState } from 'piral-core'
import { SwitchErrorInfo } from 'piral-core'
import { Link } from 'react-router'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import PageSkeleton from './components/PageSkeleton'
import ErrorMessage from './components/ErrorMessage'
import LayoutErrorBoundary from './components/LayoutErrorBoundary'
import PageNotFound from './components/PageNotFound'
import ReloadButton from './components/ReloadButton'

// Piral renders one of these when something fails. Errors from a pilet's page
// or extension stay inside that page or extension, so the navbar and footer
// keep working.
export const errors: Partial<ErrorComponentsState> = {
  not_found: () => <PageNotFound />,
  page: ({ pilet }) => (
    <ErrorMessage
      title="Something went wrong"
      message={`This page${pilet ? ` (from ${pilet})` : ''} stopped working. The rest of the site still works.`}
      action={<ReloadButton />}
    />
  ),
  extension: () => (
    <ErrorMessage
      title="This section is unavailable"
      message="This part of the page stopped working. The rest of the site still works."
      action={<ReloadButton />}
    />
  ),
  loading: () => (
    <ErrorMessage
      title="We couldn't load the shop"
      message="Please check your connection and try again."
      action={<ReloadButton />}
    />
  ),
  unknown: () => (
    <ErrorMessage
      title="Something went wrong"
      message="An unexpected error occurred."
      action={<ReloadButton />}
    />
  ),
}

// In place of the navbar if it crashes: there is still a way home.
const plainNavbar = (
  <header className="border-border bg-background border-b px-4 py-4 sm:px-6 lg:px-8">
    <Link
      to="/"
      className="text-foreground font-serif text-xl tracking-wide uppercase"
    >
      Kelly Felder
    </Link>
  </header>
)

export const layout: Partial<ComponentsState> = {
  ErrorInfo: (props) => <SwitchErrorInfo {...props} />,
  LoadingIndicator: () => <PageSkeleton />,
  Layout: ({ children }) => (
    <div className="flex min-h-screen flex-col">
      <LayoutErrorBoundary name="navbar" fallback={plainNavbar}>
        <Navbar />
      </LayoutErrorBoundary>
      <main className="flex-1">{children}</main>
      <LayoutErrorBoundary name="footer">
        <Footer />
      </LayoutErrorBoundary>
    </div>
  ),
}
