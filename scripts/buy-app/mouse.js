// A finger can swipe the category row, photos and product rows; this lets a mouse drag them too.
let drag = null
const sideways = el => { for (; el && el !== document.body; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return el }
addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' || e.button || e.target.closest('input')) return
  const el = sideways(e.target)
  drag = el && { el, x: e.clientX, from: el.scrollLeft, moved: false }
})
addEventListener('pointermove', e => {
  if (!drag) return
  const by = e.clientX - drag.x
  if (!drag.moved && Math.abs(by) < 5) return
  drag.moved = true
  drag.el.style.scrollSnapType = 'none'
  drag.el.scrollLeft = drag.from - by
})
const drop = () => {
  if (!drag) return
  const { el, moved, from } = drag
  drag = null
  if (!moved) return
  addEventListener('click', e => { e.stopPropagation(); e.preventDefault() }, { capture: true, once: true })
  setTimeout(() => dispatchEvent(new MouseEvent('click'))) // when the release made no click, use the guard up
  // photos settle on the next one, in the way they were dragged
  el.style.scrollSnapType = ''
  if (getComputedStyle(el).scrollSnapType.startsWith('x mandatory')) {
    const w = el.clientWidth, d = el.scrollLeft - from, n = Math.round(from / w) + (Math.abs(d) > 40 ? Math.sign(d) : 0)
    el.scrollTo({ left: n * w, behavior: 'smooth' })
  }
}
addEventListener('pointerup', drop); addEventListener('pointercancel', drop)
addEventListener('dragstart', e => e.preventDefault())
