// Size and colour options as in the newer Figma design (5197:56651): a photo per colour, equal size tiles, what is
// picked beside the heading, and sold-out options struck through. Used on the product page, quick view and add sheet.
import { useBuy } from '@buy/engine.jsx'
import { SWATCH } from '@buy/data.js'
import { Pick } from './ui.jsx'

const isColour = o => /colou?r/i.test(o.name)
/** a colour name as a CSS colour: "Navy", "Sand Beige" → beige */
const cssColour = name => {
  const words = name.toLowerCase().split(' ')
  return SWATCH[name] ?? [words.join(''), words[words.length - 1], words[0]].find(c => CSS.supports('color', c))
}

export function OptionGroups({ p, s }) {
  const { A } = useBuy()
  const at = name => p.opts.findIndex(o => o.name === name)
  const fits = (v, sel) => p.opts.every((o, i) => sel[o.name] === undefined || v.attrs[i] === sel[o.name])
  const inStock = sel => !p.vars || p.vars.some(v => v.stock > 0 && fits(v, sel))
  const groups = [...p.opts].sort((a, b) => isColour(b) - isColour(a)) // colour first
  /** what is picked in the groups above `o`, with `v` picked in it */
  const upTo = (o, v) => ({ ...Object.fromEntries(groups.slice(0, groups.indexOf(o)).map(g => [g.name, s.sel[g.name]])), [o.name]: v })
  /** a colour is sold out when none of it is left; a size, when it is not left in the picked colour */
  const canPick = (o, v) => inStock(upTo(o, v))
  const pick = (o, v, e) => {
    const next = { ...s.sel, [o.name]: v }
    // keep the other options when that mix is in stock, else move to one that is
    if (!inStock(next)) {
      const other = p.vars.find(x => x.stock > 0 && fits(x, upTo(o, v)))
      if (other) p.opts.forEach((g, i) => { next[g.name] = other.attrs[i] })
    }
    p.opts.forEach(g => { if (next[g.name] !== s.sel[g.name]) A.selopt(p.id, g.name, next[g.name]) })
    // the big photo follows the picked colour
    const own = isColour(o) ? p.img.indexOf(photoOf(o, v)) : -1
    const track = e.currentTarget.closest('.bp2, .bp-qv')?.querySelector('.bp2-track, .bp-track')
    if (own >= 0) track?.scrollTo({ left: own * track.clientWidth, behavior: 'smooth' })
  }
  const photoOf = (o, v) => p.vars?.find(x => x.attrs[at(o.name)] === v && x.img)?.img

  return (
    <div className="bp2-opts">
      {groups.map(o => (
        <div key={o.name} className="bp2-og">
          <p className="bp2-ol">{o.name}: <b>{s.sel[o.name]}</b></p>
          <div className="bp2-chips">
            {o.values.map(({ v }, i) => {
              const ok = canPick(o, v), own = isColour(o) && photoOf(o, v)
              return (
                <Pick key={v} kind={isColour(o) ? 'photo' : 'tile'} on={s.sel[o.name] === v} disabled={!ok} aria-label={ok ? v : `${v}, out of stock`} onClick={e => pick(o, v, e)}>
                  {/* no photo of its own: the product photo, tinted (the first colour is the one photographed) */}
                  {isColour(o) ? <span className="pick-img"><img src={own || p.img[0]} alt="" className={own || !i ? '' : 'plain'} />{own || !i ? null : <i style={{ background: cssColour(v) }} />}</span> : null}
                  <span>{v}</span>
                </Pick>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
