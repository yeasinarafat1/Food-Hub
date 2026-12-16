import { useId } from 'react'

const VIEWBOX_WIDTH = 640
const VIEWBOX_HEIGHT = 200

function buildPoints(series, padding) {
  const max = Math.max(...series.map((point) => point.value))
  const plotWidth = VIEWBOX_WIDTH - padding.left - padding.right
  const plotHeight = VIEWBOX_HEIGHT - padding.top - padding.bottom
  const stepX = series.length > 1 ? plotWidth / (series.length - 1) : 0

  return series.map((point, index) => ({
    ...point,
    x: padding.left + index * stepX,
    y: padding.top + plotHeight - (point.value / max) * plotHeight,
  }))
}

/**
 * Line or area chart for revenue-style series. Decorative detail lives in the
 * SVG; the aria-label carries the summary for screen readers.
 */
export function LineChart({ series, ariaLabel, area = false, showGrid = true, formatValue }) {
  const gradientId = `line-fill-${useId().replace(/:/g, '')}`
  const padding = { top: 16, right: 12, bottom: 28, left: showGrid ? 44 : 12 }
  const points = buildPoints(series, padding)
  const plotBottom = VIEWBOX_HEIGHT - padding.bottom
  const max = Math.max(...series.map((point) => point.value))
  const line = points.map((point) => `${point.x},${point.y}`).join(' ')
  const plotWidth = VIEWBOX_WIDTH - padding.left - padding.right
  const filledArea = `${padding.left},${plotBottom} ${line} ${padding.left + plotWidth},${plotBottom}`
  const gridSteps = 4

  return (
    <svg
      viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
      role="img"
      aria-label={ariaLabel}
      className="h-56 w-full"
    >
      {area ? (
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#20a36b" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#20a36b" stopOpacity="0" />
          </linearGradient>
        </defs>
      ) : null}

      {showGrid
        ? Array.from({ length: gridSteps + 1 }, (_, index) => {
            const y = padding.top + ((plotBottom - padding.top) / gridSteps) * index
            const value = Math.round((max / gridSteps) * (gridSteps - index))
            return (
              <g key={index}>
                <line x1={padding.left} x2={padding.left + plotWidth} y1={y} y2={y} stroke="#e7ece8" />
                <text x={padding.left - 8} y={y + 4} textAnchor="end" fill="#55615b" fontSize="11">
                  {formatValue ? formatValue(value) : value}
                </text>
              </g>
            )
          })
        : null}

      {!showGrid ? (
        <line
          x1={padding.left}
          x2={padding.left + plotWidth}
          y1={plotBottom}
          y2={plotBottom}
          stroke="#e7ece8"
        />
      ) : null}

      {area ? <polygon points={filledArea} fill={`url(#${gradientId})`} /> : null}

      <polyline
        points={line}
        fill="none"
        stroke={area ? '#20a36b' : '#174d3a'}
        strokeWidth={area ? 2.5 : 3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {points.map((point) => (
        <g key={point.label}>
          <circle
            cx={point.x}
            cy={point.y}
            r={area ? 3.5 : 4}
            fill={area ? '#174d3a' : '#ffffff'}
            stroke={area ? 'none' : '#174d3a'}
            strokeWidth={area ? 0 : 2.5}
          />
          <text x={point.x} y={VIEWBOX_HEIGHT - 8} textAnchor="middle" fill="#55615b" fontSize="11">
            {point.label}
          </text>
        </g>
      ))}
    </svg>
  )
}

export function BarChart({ series, ariaLabel, formatValue }) {
  const padding = { top: 24, right: 12, bottom: 28, left: 12 }
  const max = Math.max(...series.map((point) => point.value))
  const plotHeight = VIEWBOX_HEIGHT - padding.top - padding.bottom
  const slot = (VIEWBOX_WIDTH - padding.left - padding.right) / series.length
  const barWidth = Math.min(42, slot * 0.6)

  return (
    <svg
      viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
      role="img"
      aria-label={ariaLabel}
      className="h-56 w-full"
    >
      {series.map((point, index) => {
        const height = (point.value / max) * plotHeight
        const x = padding.left + index * slot + (slot - barWidth) / 2
        const y = padding.top + plotHeight - height
        return (
          <g key={point.label}>
            <rect x={x} y={y} width={barWidth} height={height} rx="6" fill="#20a36b" />
            <text
              x={x + barWidth / 2}
              y={VIEWBOX_HEIGHT - 8}
              textAnchor="middle"
              fill="#55615b"
              fontSize="11"
            >
              {point.label}
            </text>
            {formatValue ? (
              <text x={x + barWidth / 2} y={y - 6} textAnchor="middle" fill="#202923" fontSize="10">
                {formatValue(point.value)}
              </text>
            ) : null}
          </g>
        )
      })}
    </svg>
  )
}
