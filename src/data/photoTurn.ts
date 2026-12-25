// Photos sent one by one, each to the next item that has none.

/** The next one after `at` for which `has` is false, going round once; null when all have it. */
export function nextWithout<T>(list: readonly T[], at: number, has: (x: T) => boolean): T | null {
  for (let i = 1; i <= list.length; i++) {
    const x = list[(at + i + list.length) % list.length]
    if (!has(x)) return x
  }
  return null
}
