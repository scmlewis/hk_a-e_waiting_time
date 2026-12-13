import type { TrendDirection } from '../utils/trendHistory'

interface SparklineProps {
  series: number[]
  direction: TrendDirection
  width?: number
  height?: number
}

export function Sparkline({ series, direction, width = 64, height = 20 }: SparklineProps) {
  if (series.length < 2) {
    return null
  }

  const min = Math.min(...series)
  const max = Math.max(...series)
  const range = max - min || 1
  const padX = 2
  const padY = 3
  const usableW = width - padX * 2
  const usableH = height - padY * 2

  const points = series.map((value, index) => {
    const x = padX + (index / (series.length - 1)) * usableW
    const y = padY + usableH - ((value - min) / range) * usableH
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })

  const strokeColor =
    direction === 'rising'
      ? 'var(--status-long)'
      : direction === 'clearing'
        ? 'var(--status-short)'
        : 'var(--ink-muted)'

  const lastPoint = points[points.length - 1].split(',')

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points.join(' ')}
      />
      <circle cx={lastPoint[0]} cy={lastPoint[1]} r="2.2" fill={strokeColor} />
    </svg>
  )
}
