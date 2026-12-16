/**
 * Storefront demo menu. Prices are plain numbers formatted by `lib/format.js`;
 * the server will own real prices and totals once ordering is wired.
 */
export const MENU_CATEGORIES = [
  'All',
  'Burgers',
  'Pizza',
  'Pasta & Steaks',
  'Rice Meals',
  'Drinks',
  'Desserts',
]

export const SORT_OPTIONS = [
  { value: 'featured', label: 'Sort: Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
]

export const MENU_DISHES = [
  {
    id: 1,
    name: 'Crispy Chicken Burger',
    category: 'Burgers',
    price: 14,
    rating: 4.9,
    description: 'Buttermilk fried chicken, aged cheddar, herb slaw on toasted brioche.',
    icon: 'lunch_dining',
  },
  {
    id: 2,
    name: 'Wood-Fired Margherita',
    category: 'Pizza',
    price: 16,
    rating: 4.8,
    description: '72-hour sourdough crust, San Marzano tomatoes, fior di latte, basil.',
    icon: 'local_pizza',
  },
  {
    id: 3,
    name: '12oz Prime Ribeye Steak',
    category: 'Pasta & Steaks',
    price: 32,
    rating: 4.9,
    description: 'Char-grilled over oak embers with rosemary garlic butter and shallots.',
    icon: 'outdoor_grill',
  },
  {
    id: 4,
    name: 'Seared Salmon Rice Bowl',
    category: 'Rice Meals',
    price: 21,
    rating: 4.9,
    description: 'Teriyaki glazed salmon, jasmine rice, avocado, edamame, sesame.',
    icon: 'set_meal',
  },
  {
    id: 5,
    name: 'Artisan Carbonara',
    category: 'Pasta & Steaks',
    price: 19,
    rating: 4.8,
    description: 'Bronze-die spaghetti, crispy pancetta, pecorino romano, black pepper.',
    icon: 'ramen_dining',
  },
  {
    id: 6,
    name: 'Grilled Caesar Salad',
    category: 'Pasta & Steaks',
    price: 15,
    rating: 4.7,
    description: 'Romaine hearts, shaved parmesan, garlic sourdough croutons.',
    icon: 'nutrition',
  },
  {
    id: 7,
    name: 'Iced Matcha Latte',
    category: 'Drinks',
    price: 6.5,
    rating: 4.9,
    description: 'Ceremonial grade Uji matcha layered over cold oat milk.',
    icon: 'local_cafe',
  },
  {
    id: 8,
    name: 'Chocolate Lava Cake',
    category: 'Desserts',
    price: 9.5,
    rating: 4.9,
    description: 'Warm dark chocolate molten centre with fresh raspberries.',
    icon: 'cake',
  },
  {
    id: 9,
    name: 'Sea Salt French Fries',
    category: 'Burgers',
    price: 6,
    rating: 4.7,
    description: 'Double-cooked Kennebec potatoes tossed in flaky sea salt.',
    icon: 'fastfood',
  },
]

/** Portion options in the dish detail dialog. */
export const PORTION_OPTIONS = [
  { value: 'standard', label: 'Standard', hint: 'Included', extra: 0 },
  { value: 'large', label: 'Double / Large', hint: '+$4.00', extra: 4 },
]

/** Optional extras in the dish detail dialog. */
export const CUSTOMIZATION_OPTIONS = [
  { id: 'aioli', label: 'Extra Truffle Aioli', price: 1.5 },
  { id: 'gluten-free', label: 'Gluten-Free Preparation', price: 0 },
]

export const ORDER_TYPES = [
  { value: 'dine-in', label: 'Dine-In' },
  { value: 'takeaway', label: 'Takeaway' },
  { value: 'delivery', label: 'Delivery' },
]

export const DINING_TABLES = [
  'Table 01 · Window (4 seats)',
  'Table 04 · Main Hall (6 seats)',
  'Table 07 · Patio (4 seats)',
]

export const PAYMENT_METHODS = [
  'Credit / Debit Card',
  'Online Payment (Apple Pay / Stripe)',
  'Cash at Table / Counter',
]

/** Demo bag that matches the mockup's checkout state. */
export const INITIAL_CART = [
  { id: 1, qty: 1 },
  { id: 2, qty: 1 },
]

export const TAX_RATE = 0.08
