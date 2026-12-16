/** Join class names, dropping falsy values. */
export const cn = (...values) => values.filter(Boolean).join(' ')
