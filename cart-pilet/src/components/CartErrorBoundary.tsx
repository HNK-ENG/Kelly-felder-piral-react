import { Component, type ErrorInfo, type ReactNode } from 'react'
import PartError from './PartError'

type CartErrorBoundaryProps = { children: ReactNode }
type CartErrorBoundaryState = { failed: boolean }

export default class CartErrorBoundary extends Component<
  CartErrorBoundaryProps,
  CartErrorBoundaryState
> {
  state: CartErrorBoundaryState = { failed: false }

  static getDerivedStateFromError(): CartErrorBoundaryState {
    return { failed: true }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('[cart-pilet] A page failed.', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <PartError
        title="Something went wrong with your shopping bag"
        message="This part of the page stopped working. The rest of the site still works."
      />
    )
  }
}
