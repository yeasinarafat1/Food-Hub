/**
 * Home page editorial content. Dish cards reuse `data/menu.js` entries so the
 * storefront has one source of truth for names, prices and descriptions.
 */
export const HOME_CATEGORIES = [
  { label: 'Burgers', category: 'Burgers', icon: 'lunch_dining', image: '/images/categories/burgers.jpg' },
  { label: 'Pizza', category: 'Pizza', icon: 'local_pizza', image: '/images/categories/pizza.jpg' },
  { label: 'Pasta', category: 'Pasta & Steaks', icon: 'dinner_dining', image: '/images/categories/pasta.jpg' },
  { label: 'Rice Meals', category: 'Rice Meals', icon: 'set_meal', image: '/images/categories/rice-meals.jpg' },
  { label: 'Drinks', category: 'Drinks', icon: 'local_cafe', image: '/images/categories/drinks.jpg' },
  { label: 'Desserts', category: 'Desserts', icon: 'cake', image: '/images/categories/desserts.jpg' },
]

/** Dish ids shown in the "Made with Passion" section, in layout order. */
export const FEATURED_DISH_IDS = [3, 1, 2, 4, 5]

export const FEATURED_BADGES = {
  3: "Chef's Choice",
  1: 'Most Popular',
}

export const TESTIMONIALS = {
  featured: {
    rating: '5.0 ★★★★★ · Dine-In & Delivery Regular',
    quote:
      "FoodHub is our go-to for Friday night dinners. The 12oz Ribeye and Wood-Fired Margherita arrive with the kind of care you rarely see, whether we're seated by the window or ordering from home.",
    name: 'Elena Rostova',
    role: 'Portland Local Guide',
    avatar: '/images/avatars/elena-rostova.jpg',
  },
  supporting: [
    {
      rating: '5.0 ★★★★★',
      quote:
        'Booked a table for six in under thirty seconds. Warm, attentive service and the Crispy Chicken Burger is unmatched.',
      name: 'Marcus Vance',
      role: 'Verified Guest',
      accent: 'primary',
      avatar: '/images/avatars/marcus-vance.jpg',
    },
    {
      rating: '5.0 ★★★★★',
      quote:
        'The live order tracker made pickup effortless — walked in right as my salmon rice bowl came off the pass.',
      name: 'Nadia Patel',
      role: 'Takeaway Guest',
      accent: 'secondary',
      avatar: '/images/avatars/nadia-patel.jpg',
    },
  ],
}
