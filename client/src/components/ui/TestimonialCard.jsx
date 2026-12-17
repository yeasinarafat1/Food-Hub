import { cn } from '../../lib/cn.js'
import { Avatar } from './Tabs.jsx'

/**
 * Guest quote used on the storefront. `variant="featured"` renders the large
 * primary pull quote; the default is a slim supporting quote with an accent bar.
 */
export function TestimonialCard({ quote, name, role, rating, avatar, variant = 'supporting', accent = 'primary', className }) {
  if (variant === 'featured') {
    return (
      <blockquote
        className={cn(
          'flex flex-col justify-between gap-6 rounded-md bg-primary p-8 text-on-primary sm:p-10',
          className,
        )}
      >
        <p className="font-label text-label-md text-secondary-container">{rating}</p>
        <p className="text-headline-sm leading-relaxed text-pretty">{`“${quote}”`}</p>
        <footer className="flex items-center gap-3.5 border-t border-on-primary/15 pt-4">
          <Avatar name={name} src={avatar} />
          <div>
            <p className="text-title-md text-on-primary">{name}</p>
            <p className="text-body-sm text-on-primary/75">{role}</p>
          </div>
        </footer>
      </blockquote>
    )
  }

  return (
    <blockquote
      className={cn(
        'flex flex-col gap-3 border-l-2 py-2 pl-6',
        accent === 'secondary' ? 'border-secondary' : 'border-primary',
        className,
      )}
    >
      <p className="font-label text-label-md text-warning">{rating}</p>
      <p className="text-body-lg text-on-surface">{`“${quote}”`}</p>
      <footer className="flex items-center gap-3">
        <Avatar name={name} src={avatar} size="sm" />
        <div>
          <p className="text-title-sm text-on-surface">{name}</p>
          <p className="text-body-sm text-on-surface-variant">{role}</p>
        </div>
      </footer>
    </blockquote>
  )
}
