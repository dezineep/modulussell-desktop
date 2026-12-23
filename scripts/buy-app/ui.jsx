// The one button for picking one of several: sizes, colours, UPI apps, ways to pay, a two-way switch.
// `kind` is its shape (tile, photo, row, seg); how it looks when picked or sold out is the same for all (sell.css).
export const Pick = ({ kind, on, ...rest }) => <button className={`pick ${kind}${on ? ' on' : ''}`} aria-pressed={on} {...rest} />
