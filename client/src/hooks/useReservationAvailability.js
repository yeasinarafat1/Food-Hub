import { useEffect, useState } from 'react'
import { buildStartsAt } from '../lib/reservation.js'
import { reservationService } from '../services/reservation.js'

const IDLE = {
  status: 'idle',
  table: null,
  message: 'Pick a date and time to check availability.',
}

const CHECKING = {
  status: 'checking',
  table: null,
  message: 'Checking availability…',
}

/**
 * Debounced availability check for a chosen date, time slot and party size.
 * The server result is advisory; POST /reservations re-checks atomically.
 */
export function useReservationAvailability({ date, time, guests, reloadKey = 0 }) {
  const [result, setResult] = useState({ key: null, availability: null })
  const requestKey = `${date}|${time}|${guests}|${reloadKey}`

  useEffect(() => {
    const startsAt = buildStartsAt(date, time)
    if (!startsAt) return undefined

    let cancelled = false
    const timer = setTimeout(() => {
      if (startsAt.getTime() <= Date.now()) {
        setResult({
          key: requestKey,
          availability: {
            status: 'unavailable',
            table: null,
            message: 'Choose a future date and time.',
          },
        })
        return
      }

      reservationService
        .checkAvailability({ startsAt: startsAt.toISOString(), guests })
        .then((response) => {
          if (cancelled) return
          setResult({
            key: requestKey,
            availability: response.available
              ? { status: 'available', table: response.table, message: '' }
              : {
                  status: 'unavailable',
                  table: null,
                  message: 'No table is free for that time. Try another slot.',
                },
          })
        })
        .catch((error) => {
          if (cancelled) return
          setResult({
            key: requestKey,
            availability: {
              status: 'unavailable',
              table: null,
              message: error?.message ?? 'Could not check availability. Try again.',
            },
          })
        })
    }, 200)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [requestKey, date, time, guests])

  if (!buildStartsAt(date, time)) return IDLE
  if (result.key !== requestKey || !result.availability) return CHECKING
  return result.availability
}
