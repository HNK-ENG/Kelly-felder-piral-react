export default function ReloadButton() {
  return (
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="text-foreground hover:text-primary-hover cursor-pointer underline"
    >
      Try again
    </button>
  )
}
