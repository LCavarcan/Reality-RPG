interface Props {
  /** 0 a 1. */
  value: number
  label: string
  color?: string
  thin?: boolean
}

export function ProgressBar({ value, label, color = 'var(--color-ember)', thin }: Props) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100)
  return (
    <div
      className={`bar ${thin ? 'bar-thin' : 'bar-segments'}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <i style={{ width: `${percent}%`, background: color }} />
    </div>
  )
}
