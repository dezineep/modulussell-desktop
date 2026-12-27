/** Set a React-controlled box's text, as if it had been typed. */
export function setBox(el: HTMLInputElement | HTMLTextAreaElement, value: string, caret = value.length) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, value)
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.setSelectionRange(caret, caret)
}

/** All of the box's text is selected, so the next key typed replaces it. */
export const allSelected = (el: HTMLInputElement) => !!el.value && el.selectionStart === 0 && el.selectionEnd === el.value.length

/** Type text where the cursor is. */
export function insertText(el: HTMLInputElement | HTMLTextAreaElement, text: string) {
  const at = el.selectionStart ?? el.value.length
  setBox(el, el.value.slice(0, at) + text + el.value.slice(el.selectionEnd ?? at), at + text.length)
}
