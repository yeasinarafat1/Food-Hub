import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../../lib/cn.js'
import { trapFocus } from '../../lib/focusTrap.js'
import { IconButton } from './IconButton.jsx'

/** Right-hand slide-over used for order and customer details. */
export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  footer,
  width = 'md',
  monoTitle = false,
  children,
}) {
  const panelRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    if (!open) return undefined

    const previouslyFocused = document.activeElement
    const previousOverflow = document.body.style.overflow
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
      } else {
        trapFocus(event, panelRef.current)
      }
    }

    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)
    panelRef.current?.focus()

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus()
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-50">
      <div aria-hidden="true" onClick={onClose} className="absolute inset-0 bg-on-surface/40" />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        className={cn(
          'absolute inset-y-0 right-0 flex h-full w-full flex-col justify-between border-l border-outline bg-surface-container-lowest shadow-lg outline-none',
          width === 'lg' ? 'max-w-xl' : 'max-w-md',
        )}
      >
        <div className="flex min-h-0 flex-1 flex-col">
          <header className="flex items-start justify-between gap-4 border-b border-outline px-5 py-4">
            <div className="flex flex-col gap-0.5">
              {title ? (
                <h2
                  id={titleId}
                  className={cn(
                    'text-headline-sm text-on-surface',
                    monoTitle && 'font-mono tabular-nums',
                  )}
                >
                  {title}
                </h2>
              ) : null}
              {subtitle ? <p className="text-body-sm text-on-surface-variant">{subtitle}</p> : null}
            </div>
            <IconButton icon="close" label="Close panel" variant="ghost" size="sm" onClick={onClose} />
          </header>

          <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        </div>

        {footer ? (
          <footer className="border-t border-outline bg-surface-container-low px-5 py-4">{footer}</footer>
        ) : null}
      </aside>
    </div>,
    document.body,
  )
}
