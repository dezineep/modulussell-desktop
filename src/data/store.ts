// A tiny shared list or value: every screen that uses it sees the same data and updates together.
// Kept in memory for the prototype; each store is replaced by its API call later.
import { useSyncExternalStore } from 'react'

export function createStore<T>(value: T) {
  const subs = new Set<() => void>()
  const get = () => value
  const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
  return {
    get, subscribe,
    set: (next: T | ((v: T) => T)) => { value = typeof next === 'function' ? (next as (v: T) => T)(value) : next; subs.forEach(f => f()) },
    use: () => useSyncExternalStore(subscribe, get),
  }
}
