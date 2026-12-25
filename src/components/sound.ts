// Sounds of the scanner page and of photos landing in Sell. High beep: barcode taken. Two low: it did not reach the
// computer. Two rising notes: photos are there. iPhones have no vibration for web
// pages and stay silent until a tap, so `wakeSound` runs on the first button press.
let ctx: AudioContext | null = null
export const wakeSound = () => { ctx ??= new AudioContext(); void ctx.resume() }

function tone(hz: number, seconds: number, after = 0, loud = 0.8) {
  if (!ctx) return
  if (ctx.state !== 'running') void ctx.resume() // a phone call or the lock screen pauses it
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + after
  o.frequency.value = hz
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(loud, t + 0.004)
  g.gain.setValueAtTime(loud, t + seconds - 0.004)
  g.gain.linearRampToValueAtTime(0, t + seconds)
  o.connect(g).connect(ctx.destination)
  o.start(t); o.stop(t + seconds)
}
export const beepTaken = () => tone(2700, 0.11)
export const beepFailed = () => { ready(); tone(420, 0.13); tone(420, 0.13, 0.2) }
// in Sell itself no button starts the sound, but browsers only allow it after a first click or key on the page
const ready = () => { if (!ctx && navigator.userActivation?.hasBeenActive !== false) wakeSound() }
export function successSound() {
  ready()
  tone(1047, 0.09, 0, 0.4); tone(1568, 0.16, 0.1, 0.4)
}

/** Camera shutter: two short clicks, opening and closing. Only for photos; barcodes keep the beep. */
export function clickShutter() {
  if (!ctx) return
  if (ctx.state !== 'running') void ctx.resume()
  const { sampleRate } = ctx, length = Math.round(sampleRate * 0.12), sound = ctx.createBuffer(1, length, sampleRate), d = sound.getChannelData(0)
  const click = (at: number, loud: number) => { for (let i = Math.round(at * sampleRate); i < length; i++) d[i] += (Math.random() * 2 - 1) * loud * Math.exp(-(i / sampleRate - at) * 260) }
  click(0, 0.9); click(0.065, 0.6)
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter()
  s.buffer = sound
  f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 0.8
  s.connect(f).connect(ctx.destination)
  s.start()
}
