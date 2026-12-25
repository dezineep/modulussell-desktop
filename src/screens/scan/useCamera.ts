// Live back camera and barcode reading (zxing-cpp, the same reader as the Android app; Safari has none of its own).
import { useCallback, useEffect, useRef, useState } from 'react'
import { smallPhoto } from '../../data/photo'
import { prepareZXingModule, readBarcodes, type ReaderOptions } from 'zxing-wasm/reader'
import wasm from 'zxing-wasm/reader/zxing_reader.wasm?url'
import scanGate from './scanGate'

prepareZXingModule({ overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasm : prefix + path) } })

const READ: ReaderOptions = {
  formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE', 'Code128', 'Code39', 'ITF', 'QRCode', 'DataMatrix'],
  tryHarder: true, tryRotate: true, maxNumberOfSymbols: 1, minLineCount: 3,
}
const LABEL: Record<string, string> = { EAN13: 'EAN-13', EAN8: 'EAN-8', UPCA: 'UPC-A', UPCE: 'UPC-E', Code128: 'Code 128', Code39: 'Code 39', QRCode: 'QR code', DataMatrix: 'Data Matrix' }

export type CameraState = 'off' | 'starting' | 'on' | 'blocked' | 'failed' | 'none'
type Torch = MediaTrackCapabilities & { torch?: boolean }

/** barcodes read fastest at 1080p; a photo needs more detail */
const SCAN = { width: { ideal: 1920 }, height: { ideal: 1080 } }, PHOTO = { width: { ideal: 3840 }, height: { ideal: 2160 } }

export default function useCamera(onCode: (code: string, format: string) => void, paused: boolean, photo: boolean) {
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const busy = useRef(false)
  const [state, setState] = useState<CameraState>('off')
  const [torch, setTorchOn] = useState<boolean | null>(null) // null: this camera has none
  const size = photo ? PHOTO : SCAN
  const live = useRef({ onCode, paused, size })
  live.current = { onCode, paused, size }

  const stop = () => { stream.current?.getTracks().forEach(t => t.stop()); stream.current = null }
  const start = useCallback(async () => {
    if (busy.current) return
    if (!navigator.mediaDevices?.getUserMedia) return setState('none')
    busy.current = true
    setState('starting')
    stop()
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', ...live.current.size } })
      const el = video.current
      if (!el) { s.getTracks().forEach(t => t.stop()); return } // the page closed meanwhile
      stream.current = s
      el.srcObject = s
      await el.play()
      setTorchOn((s.getVideoTracks()[0].getCapabilities?.() as Torch | undefined)?.torch ? false : null)
      setState('on')
    } catch (e) {
      stop()
      setState((e as Error).name === 'NotAllowedError' ? 'blocked' : 'failed')
    } finally { busy.current = false }
  }, [])
  useEffect(() => stop, [])

  // read the part of the picture that is on screen, one frame after another
  useEffect(() => {
    if (state !== 'on') return
    const gate = scanGate(), canvas = document.createElement('canvas'), ctx = canvas.getContext('2d', { willReadFrequently: true })!
    let running = true, timer = 0
    const next = async () => {
      const el = video.current
      if (el && !live.current.paused && !document.hidden && el.videoWidth && el.clientWidth) {
        const k = Math.max(el.clientWidth / el.videoWidth, el.clientHeight / el.videoHeight)
        const w = Math.round(el.clientWidth / k), h = Math.round(el.clientHeight / k)
        canvas.width = w; canvas.height = h
        ctx.drawImage(el, (el.videoWidth - w) / 2, (el.videoHeight - h) / 2, w, h, 0, 0, w, h)
        const [one] = await readBarcodes(ctx.getImageData(0, 0, w, h), READ).catch(() => [])
        if (!running) return
        if (one?.text && gate(one.text, one.format === 'QRCode' || one.format === 'DataMatrix', performance.now())) live.current.onCode(one.text, LABEL[one.format] ?? 'Barcode')
      }
      timer = window.setTimeout(next, 40)
    }
    void next()
    return () => { running = false; clearTimeout(timer) }
  }, [state])

  // the phone was locked or another app was open: iPhones end or pause the camera; the screen stays awake while scanning
  useEffect(() => {
    if (state !== 'on') return
    let awake: WakeLockSentinel | undefined, gone = false
    const back = () => {
      if (document.hidden) return
      if (stream.current?.getVideoTracks()[0]?.readyState !== 'live') void start()
      else video.current?.play().catch(() => {})
      navigator.wakeLock?.request('screen').then(l => { if (gone) void l.release(); else awake = l }).catch(() => {})
    }
    back()
    document.addEventListener('visibilitychange', back)
    return () => { gone = true; document.removeEventListener('visibilitychange', back); void awake?.release() }
  }, [state, start])

  const tune = (on: boolean | null) => stream.current?.getVideoTracks()[0]
    ?.applyConstraints({ ...live.current.size, ...(on == null ? {} : { advanced: [{ torch: on } as MediaTrackConstraintSet] }) })
  const setTorch = (on: boolean) => tune(on)?.then(() => setTorchOn(on)).catch(() => setTorchOn(null))
  const lit = useRef(torch)
  lit.current = torch
  useEffect(() => { if (state === 'on') void tune(lit.current)?.catch(() => {}) }, [photo, state])

  /** the picture inside `frame` right now */
  const shoot = (frame: HTMLElement) => {
    const el = video.current!, v = el.getBoundingClientRect(), f = frame.getBoundingClientRect()
    const k = Math.max(v.width / el.videoWidth, v.height / el.videoHeight) // object-cover
    const at = (px: number, start: number, box: number, full: number) => (px - start - box / 2) / k + full / 2
    return smallPhoto(el, { x: at(f.left, v.left, v.width, el.videoWidth), y: at(f.top, v.top, v.height, el.videoHeight), w: f.width / k, h: f.height / k })
  }
  return { video, state, start, torch, setTorch, shoot }
}
