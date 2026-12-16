import { Icon } from './Icon.jsx'
import { IconButton } from './IconButton.jsx'

/** Bottom-right status message for demo actions. */
export function Toast({ message, onDismiss }) {
  if (!message) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-4 z-[60] flex max-w-sm items-center gap-2.5 rounded-md bg-primary px-4 py-3 font-label text-label-lg text-on-primary shadow-lg motion-enter sm:right-5 sm:bottom-5"
    >
      <Icon name="check_circle" size={18} className="shrink-0 text-secondary" />
      <span className="flex-1">{message}</span>
      <IconButton
        icon="close"
        label="Dismiss notification"
        variant="ghost"
        size="sm"
        onClick={onDismiss}
        className="text-on-primary/80 hover:bg-on-primary/10 hover:text-on-primary"
      />
    </div>
  )
}
