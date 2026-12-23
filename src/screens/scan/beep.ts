// The shop-scanner beep. High: barcode taken. Two low: it did not reach the computer. iPhones have no vibration for web
// pages and stay silent until a tap, so `wakeSound` runs on the first button press.
let ctx: AudioContext | null = null
export const wakeSound = () => { ctx ??= new AudioContext(); void ctx.resume() }

function tone(hz: number, seconds: number, after = 0) {
  if (!ctx) return
  if (ctx.state !== 'running') void ctx.resume() // a phone call or the lock screen pauses it
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + after
  o.frequency.value = hz
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(0.8, t + 0.004)
  g.gain.setValueAtTime(0.8, t + seconds - 0.004)
  g.gain.linearRampToValueAtTime(0, t + seconds)
  o.connect(g).connect(ctx.destination)
  o.start(t); o.stop(t + seconds)
}
export const beepTaken = () => tone(2700, 0.11)
export const beepFailed = () => { tone(420, 0.13); tone(420, 0.13, 0.2) }
