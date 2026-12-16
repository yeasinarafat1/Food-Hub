import { useCallback, useMemo, useState } from 'react'
import { CartContext } from './useCart.js'

function lineKey(dishId, portion, extras) {
  return [dishId, portion, [...extras].sort().join(',')].join('|')
}

/**
 * Storefront bag. Each line keeps the dish snapshot it was added with plus the
 * chosen portion/extras codes; the server re-prices everything on checkout.
 */
export function CartProvider({ children }) {
  const [lines, setLines] = useState([])

  const add = useCallback(
    (dish, { qty = 1, portion = 'standard', extras = [], options = [], unitPrice = null } = {}) => {
      if (!dish || dish.id === undefined || dish.id === null) return
      if (qty <= 0) return

      const key = lineKey(dish.id, portion, extras)
      setLines((current) => {
        const existing = current.find((line) => line.key === key)
        if (existing) {
          return current.map((line) =>
            line.key === key ? { ...line, qty: line.qty + qty } : line,
          )
        }

        return [
          ...current,
          {
            key,
            id: dish.id,
            qty,
            portion,
            extras,
            options,
            unitPrice: unitPrice ?? dish.price,
            dish,
          },
        ]
      })
    },
    [],
  )

  const setQty = useCallback((key, qty) => {
    setLines((current) =>
      qty <= 0
        ? current.filter((line) => line.key !== key)
        : current.map((line) => (line.key === key ? { ...line, qty } : line)),
    )
  }, [])

  const clear = useCallback(() => setLines([]), [])

  const value = useMemo(() => {
    const items = lines.map((line) => ({
      ...line,
      name: line.dish?.name ?? 'Dish',
      icon: line.dish?.icon ?? 'restaurant_menu',
      imageUrl: line.dish?.imageUrl ?? '',
    }))

    const count = items.reduce((sum, item) => sum + item.qty, 0)
    const subtotal = items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0)

    return { items, count, subtotal, add, setQty, clear }
  }, [lines, add, setQty, clear])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
