// The right Alt key on many Windows keyboards is AltGr: the browser reports it as "AltGraph", not Alt, so no shortcut saw it.
// It is sent on as a plain Alt. If no shortcut takes it, the key still types its own character (₹, é…).
const plain = ({ code, key }: KeyboardEvent) => /^Key([A-Z])$/.exec(code)?.[1].toLowerCase() ?? /^Digit(\d)$/.exec(code)?.[1] ?? key

export function rightAltIsAlt() {
  const h = (e: KeyboardEvent) => {
    if (!e.getModifierState?.('AltGraph') || e.key === 'AltGraph' || e.key === 'Control') return
    e.stopImmediatePropagation()
    const alt = new KeyboardEvent(e.type, { key: plain(e), code: e.code, altKey: true, shiftKey: e.shiftKey, repeat: e.repeat, bubbles: true, cancelable: true })
    if (!(e.target ?? window).dispatchEvent(alt)) e.preventDefault()
  }
  window.addEventListener('keydown', h, true)
  window.addEventListener('keyup', h, true)
}
