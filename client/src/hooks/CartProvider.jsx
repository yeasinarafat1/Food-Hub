import { useCallback, useMemo, useState } from 'react'
import { INITIAL_CART, MENU_DISHES, TAX_RATE } from '../data/menu.js'
import { CartContext } from './useCart.js'

function lineKey(dishId, unitPrice, options) {
  return [dishId, unitPrice ?? 'base', ...options].join('|')
}

function findDemoDish(dishId) {
  return MENU_DISHES.find((dish) => dish.id === dishId) ?? null
}

/**
 * Client-only storefront bag. Each line keeps the dish snapshot it was added
 * with (name, price, image, icon) so API dishes and demo dishes both work.
 */
export function CartProvider({ children }) {
  const [lines, setLines] = useState(() =>
    INITIAL_CART.map((line) => ({
      key: lineKey(line.id, null, []),
      id: line.id,
      qty: line.qty,
      unitPrice: null,
      options: [],
      dish: findDemoDish(line.id),
    })),
  )

  const add = useCallback((dish, { qty = 1, unitPrice = null, options = [] } = {}) => {
    if (!dish || dish.id === undefined || dish.id === null) return

    const key = lineKey(dish.id, unitPrice, options)
    setLines((current) => {
      const existing = current.find((line) => line.key === key)
      if (existing) {
        return current.map((line) => (line.key === key ? { ...line, qty: line.qty + qty } : line))
      }

      return [...current, { key, id: dish.id, qty, unitPrice, options, dish }]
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
        const dish = line.dish ?? findDemoDish(line.id)
        if (!dish) return null
        return {
          ...line,
          name: dish.name,
          icon: dish.icon ?? 'restaurant_menu',
          imageUrl: dish.imageUrl ?? '',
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
