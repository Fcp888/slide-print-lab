import type { CSSProperties } from 'react'

export function Slider({
  label,
  value,
  min,
  max,
  change,
  unit = '',
}: {
  label: string
  value: number
  min: number
  max: number
  change: (v: number) => void
  unit?: string
}) {
  return (
    <label className="slider">
      {label}
      <input
        type="range"
        style={{ '--fill': ((value - min) / (max - min)) * 100 + '%' } as CSSProperties}
        min={min}
        max={max}
        value={value}
        onChange={(e) => change(+e.target.value)}
      />
      <output>
        {value}
        {unit}
      </output>
    </label>
  )
}

export function Toggle({
  label,
  on,
  change,
  disabled = false,
}: {
  label: string
  on: boolean
  change: () => void
  disabled?: boolean
}) {
  return (
    <button className="toggle" role="switch" aria-checked={on} disabled={disabled} onClick={change}>
      {label}
      <span />
    </button>
  )
}
