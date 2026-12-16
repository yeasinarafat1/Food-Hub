import { cn } from '../../lib/cn.js'

/** Titled card used to group one block of settings fields. */
export function FormSection({ title, description, children, className }) {
  return (
    <section
      className={cn(
        'flex flex-col gap-4 rounded-md border border-outline bg-surface-container-lowest p-5 shadow-card sm:p-6',
        className,
      )}
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-title-lg text-on-surface">{title}</h2>
        {description ? <p className="text-body-sm text-on-surface-variant">{description}</p> : null}
      </div>
      {children}
    </section>
  )
}
