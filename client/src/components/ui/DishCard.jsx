import { cn } from '../../lib/cn.js'
import { formatMoney } from '../../lib/format.js'
import { Button } from './Button.jsx'
import { Icon } from './Icon.jsx'

/**
 * Storefront dish card. `layout="row"` puts the media beside the copy for the
 * editorial feature grid; the default stacks media on top for the menu grid.
 */
export function DishCard({
  dish,
  layout = 'stacked',
  badge,
  mediaClassName,
  onCustomize,
  onAdd,
  className,
}) {
  const hasActions = Boolean(onCustomize || onAdd)

  return (
    <article
      className={cn(
        'flex h-full flex-col overflow-hidden rounded-md border border-outline bg-surface-container-lowest shadow-card',
        layout === 'row' && 'sm:grid sm:grid-cols-2',
        className,
      )}
    >
      <div
        className={cn(
          'relative flex items-center justify-center overflow-hidden bg-primary-container',
          layout === 'row' ? 'h-56 sm:h-full' : 'h-44',
          mediaClassName,
        )}
      >
        {dish.imageUrl ? (
          <img
            src={dish.imageUrl}
            alt={dish.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <Icon name={dish.icon ?? 'restaurant_menu'} size={56} className="text-primary/30" />
        )}
        {badge ? (
          <span className="absolute top-3 left-3 rounded-full border border-outline bg-surface-container-lowest px-2.5 py-1 font-label text-label-sm text-primary">
            {badge}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-sm tracking-wider text-primary uppercase">
              {dish.category}
            </span>
            {dish.rating !== undefined && dish.rating !== null ? (
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                <span aria-hidden="true">{dish.rating} ★</span>
                <span className="sr-only">Rated {dish.rating} out of 5</span>
              </span>
            ) : null}
          </div>

          <div className="flex items-start justify-between gap-3">
            <h3 className="text-title-lg text-on-surface">{dish.name}</h3>
            <span className="shrink-0 text-right">
              {dish.originalPrice ? (
                <span className="block text-body-sm text-on-surface-variant line-through tabular-nums">
                  {formatMoney(dish.originalPrice)}
                </span>
              ) : null}
              <span className="text-title-lg text-primary tabular-nums">
                {formatMoney(dish.price)}
              </span>
            </span>
          </div>

          <p className="text-body-sm text-on-surface-variant">{dish.description}</p>
        </div>

        {hasActions ? (
          <div className="flex items-center gap-2">
            {onCustomize ? (
              <Button variant="outline" size="sm" onClick={() => onCustomize(dish)}>
                Customize
              </Button>
            ) : null}
            {onAdd ? (
              <Button size="sm" className="flex-1" onClick={() => onAdd(dish)}>
                Add to Cart
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  )
}
