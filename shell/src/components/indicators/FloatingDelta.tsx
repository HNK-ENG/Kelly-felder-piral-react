import styles from './CountIndicator.module.css'

type FloatingDeltaProps = {
  delta: number
  onDone: () => void
}

function FloatingDelta({ delta, onDone }: FloatingDeltaProps) {
  return (
    <span
      aria-hidden="true"
      onAnimationEnd={onDone}
      className={`pointer-events-none absolute -top-1 left-1/2 -translate-x-1/2 text-xs font-semibold ${delta > 0 ? 'text-notification' : 'text-foreground-muted'} ${styles.floatUp}`}
    >
      {delta > 0 ? `+${delta}` : `−${-delta}`}
    </span>
  )
}

export default FloatingDelta
