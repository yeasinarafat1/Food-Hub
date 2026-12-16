import { Link } from 'react-router-dom'
import { cn } from '../../lib/cn.js'

/** One link column in the storefront footer. */
export function FooterLinkGroup({ title, links, className }) {
  return (
    <nav aria-label={title} className={cn('flex flex-col gap-2', className)}>
      <h2 className="font-label text-label-sm tracking-wider text-on-primary/60 uppercase">{title}</h2>
      {links.map((link) => (
        <Link
          key={`${link.to}-${link.label}`}
          to={link.to}
          className="w-fit rounded-base text-body-md text-on-primary/85 transition-colors motion-state hover:text-on-primary focus-visible:ring-2 focus-visible:ring-secondary"
        >
          {link.label}
        </Link>
      ))}
    </nav>
  )
}
