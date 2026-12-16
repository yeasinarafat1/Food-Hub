import { cn } from '../../lib/cn.js'

/**
 * Material Symbols Outlined glyph. Purely decorative: the accessible name
 * always comes from the surrounding control or text.
 */
export function Icon({ name, size = 20, className, style }) {
  return (
    <span
      aria-hidden="true"
      className={cn('material-symbols-outlined leading-none', className)}
      style={{ fontSize: size, ...style }}
    >
      {name}
    </span>
  )
}
