// Shown by Piral while pilets load (the LoadingIndicator component).
function PageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading"
      className="mx-auto max-w-7xl animate-pulse space-y-4 px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="bg-background-alt h-6 w-64 rounded" />
      <div className="bg-background-alt h-4 w-40 rounded" />
      <div className="bg-background-alt h-64 w-full rounded" />
    </div>
  )
}

export default PageSkeleton
