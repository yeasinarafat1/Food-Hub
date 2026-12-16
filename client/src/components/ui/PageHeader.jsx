import { Link } from 'react-router-dom'
import { cn } from '../../lib/cn.js'
import { Icon } from './Icon.jsx'

export function PageHeader({ breadcrumb = [], title, description, actions, className }) {
  return (
    <div className={cn('flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="flex flex-col gap-1">
        {breadcrumb.length > 0 ? (
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 font-label text-label-md text-on-surface-variant">
            {breadcrumb.map((item, index) => {
              const last = index === breadcrumb.length - 1
              return (
                <span key={item.label} className="flex items-center gap-1.5">
                  {index > 0 ? <Icon name="chevron_right" size={14} className="text-muted" /> : null}
                  {item.to && !last ? (
                    <Link to={item.to} className="rounded-base hover:text-on-surface focus-visible:ring-2 focus-visible:ring-primary">
                      {item.label}
                    </Link>
                  ) : (
                    <span className={last ? 'text-on-surface' : undefined}>{item.label}</span>
                  )}
                </span>
              )
            })}
          </nav>
        ) : null}

        <h1 className="text-headline-lg text-on-surface">{title}</h1>
        {description ? (
          <p className="text-body-md text-on-surface-variant">{description}</p>
        ) : null}
      </div>

      {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
    </div>
  )
}

export function SearchField({ id, label, placeholder, className, ...props }) {
  return (
    <div className={cn('relative w-full', className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Icon name="search" size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
      <input
        id={id}
        type="search"
        placeholder={placeholder}
        className="w-full rounded-base border border-outline bg-surface-container-lowest py-2 pr-3 pl-9 font-body text-body-md text-on-surface placeholder:text-muted focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
        {...props}
      />
    </div>
  )
}
