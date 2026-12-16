import { cn } from '../../lib/cn.js'

/**
 * Split editorial hero used by the storefront: copy and actions on the left,
 * a brand panel instead of stock photography on the right.
 */
export function Hero({ eyebrow, title, description, actions, media, children, className }) {
  return (
    <section
      className={cn(
        'mx-auto grid w-full max-w-[1200px] grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:py-16',
        className,
      )}
    >
      <div className="flex flex-col gap-6 lg:col-span-6">
        <p className="font-label text-label-md tracking-widest text-primary uppercase">{eyebrow}</p>
        <h1 className="text-display-lg-mobile text-balance text-on-surface sm:text-display-lg">{title}</h1>
        <p className="max-w-prose text-body-lg text-pretty text-on-surface-variant">{description}</p>
        {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
        {children}
      </div>

      <div className="lg:col-span-6">{media}</div>
    </section>
  )
}
