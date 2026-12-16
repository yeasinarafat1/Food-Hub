import { cn } from '../../lib/cn.js'

/**
 * White card shell for a table screen. Optional toolbar row (for search and
 * counts) or titled header row sits above the table inside the same border.
 */
export function TableCard({ toolbar, title, description, headerAction, footer, className, children }) {
  return (
    <section
      className={cn(
        'flex min-w-0 flex-col overflow-hidden rounded-md border border-outline bg-surface-container-lowest shadow-card',
        className,
      )}
    >
      {toolbar ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline p-4 sm:p-5">
          {toolbar}
        </div>
      ) : title ? (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-outline p-4 sm:p-5">
          <div className="flex flex-col gap-1">
            <h2 className="text-title-lg text-on-surface">{title}</h2>
            {description ? (
              <p className="text-body-sm text-on-surface-variant">{description}</p>
            ) : null}
          </div>
          {headerAction}
        </header>
      ) : null}

      {children}

      {footer ? (
        <div className="border-t border-outline p-4 sm:p-5">{footer}</div>
      ) : null}
    </section>
  )
}

export function Table({ className, children, ...props }) {
  return (
    <div className="w-full min-w-0 overflow-x-auto">
      <table className={cn('w-full border-collapse text-left text-body-md', className)} {...props}>
        {children}
      </table>
    </div>
  )
}

export function THead({ className, children, ...props }) {
  return (
    <thead
      className={cn(
        'bg-surface-container-low text-label-md text-on-surface-variant max-md:hidden',
        className,
      )}
      {...props}
    >
      {children}
    </thead>
  )
}

export function TBody({ className, children, ...props }) {
  return (
    <tbody className={cn('divide-y divide-outline max-md:block', className)} {...props}>
      {children}
    </tbody>
  )
}

export function Tr({ onClick, className, children, ...props }) {
  const clickable = typeof onClick === 'function'

  const handleKeyDown = clickable
    ? (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onClick(event)
        }
      }
    : undefined

  return (
    <tr
      onClick={onClick}
      onKeyDown={handleKeyDown}
      tabIndex={clickable ? 0 : undefined}
      className={cn(
        'max-md:block',
        clickable &&
          'cursor-pointer transition-colors motion-state hover:bg-surface-container-low focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary',
        className,
      )}
      {...props}
    >
      {children}
    </tr>
  )
}

export function Th({ className, children, ...props }) {
  return (
    <th
      scope="col"
      className={cn('border-b border-outline px-3 py-3 font-label whitespace-nowrap', className)}
      {...props}
    >
      {children}
    </th>
  )
}

export function Td({ label, className, children, ...props }) {
  return (
    <td
      className={cn(
        'px-3 py-3 align-middle',
        label && 'max-md:flex max-md:items-center max-md:justify-between max-md:gap-4 max-md:py-2',
        className,
      )}
      {...props}
    >
      {label ? (
        <span className="shrink-0 font-body text-body-sm text-on-surface-variant md:hidden">
          {label}
        </span>
      ) : null}
      {label ? (
        <span className="min-w-0 max-md:flex max-md:justify-end max-md:text-right md:contents">
          {children}
        </span>
      ) : (
        children
      )}
    </td>
  )
}
