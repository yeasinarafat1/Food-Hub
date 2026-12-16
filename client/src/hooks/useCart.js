import { createContext, useContext } from 'react'

export const CartContext = createContext(null)

/** Storefront bag shared by the navbar badge, home quick-add and menu checkout. */
export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used inside CartProvider')
  return context
}
