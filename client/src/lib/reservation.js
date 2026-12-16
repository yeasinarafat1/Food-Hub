export const TIME_SLOTS = (() => {
  const slots = []
  for (let minutes = 11 * 60; minutes <= 22 * 60; minutes += 30) {
    const hour = Math.floor(minutes / 60)
    const minute = minutes % 60
    const value = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
    const period = hour >= 12 ? 'PM' : 'AM'
    slots.push({
      value,
      label: `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${period}`,
    })
  }
  return slots
})()

export const RESERVATION_GUEST_OPTIONS = Array.from({ length: 12 }, (_, index) => index + 1)

export const RESERVATION_STATUS_META = {
  confirmed: { label: 'Confirmed', tone: 'success' },
  seated: { label: 'Seated', tone: 'info' },
  completed: { label: 'Completed', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'error' },
  'no-show': { label: 'No-show', tone: 'warning' },
}

export const RESERVATION_STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'seated', label: 'Seated' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'no-show', label: 'No-show' },
]

export function toDateInputValue(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Build a local Date from separate date (YYYY-MM-DD) and time (HH:mm) inputs. */
export function buildStartsAt(dateValue, timeValue) {
  if (!dateValue || !timeValue) return null
  const startsAt = new Date(`${dateValue}T${timeValue}:00`)
  if (Number.isNaN(startsAt.getTime())) return null
  return startsAt
}

export function slotLabel(timeValue) {
  return TIME_SLOTS.find((slot) => slot.value === timeValue)?.label ?? timeValue
}

export function formatReservationDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatReservationTime(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatReservationDateTime(iso) {
  if (!iso) return ''
  return `${formatReservationDate(iso)} · ${formatReservationTime(iso)}`
}
