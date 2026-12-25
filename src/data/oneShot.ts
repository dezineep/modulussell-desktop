// One screen asks another to open in a certain way (Home's tiles: Orders on Pending, Customers on With dues, Products on Out of stock).
// `peek` in render, `clear` in an effect (StrictMode-safe).
export function oneShot<T>() {
  let next: T | null = null
  return { ask: (v: T) => { next = v }, peek: () => next, clear: () => { next = null } }
}
