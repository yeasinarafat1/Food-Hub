import { useCallback, useMemo, useState } from 'react'
import { INITIAL_CART, MENU_DISHES, TAX_RATE } from '../data/menu.js'
import { CartContext } from './useCart.js'

function lineKey(dishId, unitPrice, options) {
  return [dishId, unitPrice ?? 'base', ...options].join('|')
}

/**
 * Client-only storefront bag. A reload resets to the demo bag until ordering
 * is wired to the server.
 */
export function CartProvider({ children }) {
  const [lines, setLines] = useState(() =>
    INITIAL_CART.map((line) => ({
      key: lineKey(line.id, null, []),
      id: line.id,
      qty: line.qty,
      unitPrice: null,
      options: [],
    })),
  )

  const add = useCallback((dishId, { qty = 1, unitPrice = null, options = [] } = {}) => {
    if (!MENU_DISHES.some((dish) => dish.id === dishId)) return

    const key = lineKey(dishId, unitPrice, options)
    setLines((current) => {
      const existing = current.find((line) => line.key === key)
      if (existing) {
        return current.map((line) => (line.key === key ? { ...line, qty: line.qty + qty } : line))
      }

      return [...current, { key, id: dishId, qty, unitPrice, options }]
    })
  }, [])

  const setQty = useCallback((key, qty) => {
    setLines((current) =>
      qty <= 0
        ? current.filter((line) => line.key !== key)
        : current.map((line) => (line.key === key ? { ...line, qty } : line)),
    )
  }, [])

  const clear = useCallback(() => setLines([]), [])

  const value = useMemo(() => {
    const items = lines
      .map((line) => {
        const dish = MENU_DISHES.find((item) => item.id === line.id)
        if (!dish) return null
        return {
          ...line,
          name: dish.name,
          icon: dish.icon,
          unitPrice: line.unitPrice ?? dish.price,
        }
      })
      .filter(Boolean)

    const count = items.reduce((sum, item) => sum + item.qty, 0)
    const subtotal = items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0)
    const tax = subtotal * TAX_RATE

    return { items, count, subtotal, tax, total: subtotal + tax, add, setQty, clear }
  }, [lines, add, setQty, clear])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
