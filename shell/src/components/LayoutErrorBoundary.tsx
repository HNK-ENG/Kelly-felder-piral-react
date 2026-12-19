import { Component, type ErrorInfo, type ReactNode } from 'react'

type LayoutErrorBoundaryProps = {
  name: string
  fallback?: ReactNode
  children: ReactNode
}
type LayoutErrorBoundaryState = { failed: boolean }

export default class LayoutErrorBoundary extends Component<
  LayoutErrorBoundaryProps,
  LayoutErrorBoundaryState
> {
  state: LayoutErrorBoundaryState = { failed: false }

  static getDerivedStateFromError(): LayoutErrorBoundaryState {
    return { failed: true }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(
      `[shell] The ${this.props.name} failed.`,
      error,
      info.componentStack,
    )
  }

  render() {
    return this.state.failed
      ? (this.props.fallback ?? null)
      : this.props.children
  }
}
