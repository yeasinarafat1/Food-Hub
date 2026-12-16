/**
 * Storefront customization options. Prices are display estimates only; the
 * server re-prices orders from `src/common/orderPricing.js`.
 */
export const PORTION_OPTIONS = [
  { value: 'standard', label: 'Standard', hint: 'Included', extra: 0 },
  { value: 'large', label: 'Double / Large', hint: '+$4.00', extra: 4 },
]

export const CUSTOMIZATION_OPTIONS = [
  { id: 'aioli', label: 'Extra Truffle Aioli', price: 1.5 },
  { id: 'gluten-free', label: 'Gluten-Free Preparation', price: 0 },
]
