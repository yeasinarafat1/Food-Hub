import { useCallback, useEffect, useRef, useState } from 'react'

const TOAST_DURATION = 2800

/**
 * Local-only feedback for demo actions. Nothing is persisted; the message
 * simply confirms what a wired action would have done.
 */
export function useToast() {
  const [message, setMessage] = useState(null)
  const timerRef = useRef(null)

  const dismiss = useCallback(() => {
    window.clearTimeout(timerRef.current)
    setMessage(null)
  }, [])

  const show = useCallback((text) => {
    window.clearTimeout(timerRef.current)
    setMessage(text)
    timerRef.current = window.setTimeout(() => setMessage(null), TOAST_DURATION)
  }, [])

  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  return { message, show, dismiss }
}
