// Mac (and iPad with a keyboard): key caps and hint text show ⌘ for Ctrl and ⌥ for Alt.
// The handlers already accept both: Ctrl combos also fire on ⌘ (keyName), Alt letters are read from the physical key.
const nav = typeof navigator === 'undefined' ? null : navigator as Navigator & { userAgentData?: { platform?: string } }
export const IS_MAC = /mac|iphone|ipad/i.test(nav?.userAgentData?.platform || nav?.platform || '')

/** "Ctrl Enter" → "⌘ Enter", "Alt A" → "⌥ A" on a Mac; unchanged elsewhere */
export const macKeys = (s: string) => (IS_MAC ? s.replace(/\bCtrl\b/g, '⌘').replace(/\bAlt\b/g, '⌥') : s)
