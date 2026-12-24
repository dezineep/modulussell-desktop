// The app's language (Settings › Language). Screens are written in English; every text goes through tr() on its way to
// the page (texts.ts), so no screen does anything for it. Words live in words/<lang>.json: "English" → the language,
// with {} for a changing part ({1}, {2}… in the translation, so it can change the order).
// New text on a screen: run `npm run words`, it lists what still has no translation.
import { useSyncExternalStore } from 'react'
import { macKeys } from '../components/platform'
import { fade } from '../components/ui/fade'

/** `own`: the language's name as its readers write it · `font`: the same letter style in every script, next to Plus Jakarta Sans.
 *  Letters keep their normal size and width: when a text doesn't fit, use a shorter word */
export const LANGS = [
  { id: 'en', name: 'English', own: 'English', font: '' },
  { id: 'hi', name: 'Hindi', own: 'हिन्दी', font: 'Anek Devanagari' },
  { id: 'bn', name: 'Bengali', own: 'বাংলা', font: 'Anek Bangla' },
  { id: 'mr', name: 'Marathi', own: 'मराठी', font: 'Anek Devanagari' },
  { id: 'te', name: 'Telugu', own: 'తెలుగు', font: 'Anek Telugu' },
  { id: 'kn', name: 'Kannada', own: 'ಕನ್ನಡ', font: 'Anek Kannada' },
  { id: 'or', name: 'Odia', own: 'ଓଡ଼ିଆ', font: 'Anek Odia' },
  { id: 'ml', name: 'Malayalam', own: 'മലയാളം', font: 'Anek Malayalam' },
] as const
export type Lang = (typeof LANGS)[number]
type Words = Record<string, string>
/** "Refund {} by {}", kept under one of its own words so a text only meets the few patterns that could fit it */
type Pattern = { rank: number; part: string; re: RegExp; to: string }

const KEY = 'sell-lang'
const FILES = import.meta.glob<Words>('./words/*.json', { import: 'default' })
const subs = new Set<() => void>()
let lang: Lang = LANGS[0]
let words: Map<string, string> | null = null
let patterns = new Map<string, Pattern[]>()
const done = new Map<string, string>()

const listen = (f: () => void) => (subs.add(f), () => subs.delete(f))
const tell = () => subs.forEach(f => f())
export const useLang = () => useSyncExternalStore(listen, () => lang)

/** The language's letters; the browser fetches only the ones a page uses. */
async function loadFont({ font, own }: Lang) {
  if (!font) return
  const link = Object.assign(document.createElement('link'), {
    rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?family=${font.replace(' ', '+')}:wght@300..700&display=swap`,
  })
  const listed = new Promise((ok, no) => { link.onload = ok; link.onerror = no })
  document.head.append(link)
  await listed
  await Promise.all([400, 500, 600].map(w => document.fonts.load(`${w} 14px "${font}"`, own)))
}

const loading = new Map<string, [Promise<Words | undefined>, Promise<void>]>()
/** Downloads a language's words and letters once. Also called as soon as it is pointed at, so the change itself is instant.
 *  `patience`: how long (ms) to hold on for the letters; on a slow line they come in a moment after the words. */
export async function loadLang(l: Lang, patience = 1000) {
  if (!loading.has(l.id)) loading.set(l.id, [FILES[`./words/${l.id}.json`]?.() ?? Promise.resolve(undefined), loadFont(l).catch(() => { loading.delete(l.id) })])
  const [file, letters] = loading.get(l.id)!
  file.catch(() => loading.delete(l.id)) // offline: try again the next time
  await Promise.race([letters, new Promise(r => setTimeout(r, patience))])
  return file
}

function use(next: Lang, file?: Words) {
  words = file ? new Map(Object.entries(file)) : null
  patterns = new Map()
  // the longest pattern is tried first
  Object.entries(file ?? {}).filter(([k]) => k.includes('{}') && k.replace(/[^A-Za-z]/g, '').length > 2).sort((a, b) => b[0].length - a[0].length).forEach(([k, to], rank) => {
    const parts = k.split('{}'), longest = (list: string[]) => list.reduce((a, b) => (b.length > a.length ? b : a), '')
    // a word that touches a {} may be longer in the real text ("{}s"), so it can't be looked up
    const word = longest(k.match(/(?<![A-Za-z}])[A-Za-z]+(?![A-Za-z{])/g) ?? [])
    const re = new RegExp(`^${parts.map(s => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&')).join('(.+?)')}$`, 's')
    patterns.set(word, [...(patterns.get(word) ?? []), { rank, part: longest(parts), re, to }])
  })
  // small letters too: `No ${name.toLowerCase()} yet`
  words?.forEach((to, k) => { const low = k.toLowerCase(); if (!words!.has(low)) words!.set(low, to) })
  done.clear()
  lang = next
  document.documentElement.lang = next.id
  document.documentElement.style.setProperty('--font-lang', next.font ? `'${next.font}'` : 'system-ui')
  tell()
}

let asked: Lang = lang
/** The language just picked: already this one while its words are still on their way */
export const useLangPick = () => useSyncExternalStore(listen, () => asked)
/** Everything is downloaded first, then the whole app fades to the new language in one go. `also` happens in the same fade. */
export async function setLang(next: Lang, also?: () => void) {
  asked = next
  tell()
  const file = await loadLang(next).catch(e => {
    if (asked === next) { asked = lang; tell() }
    throw e
  })
  if (asked !== next) return // another one was picked while this one was on its way
  localStorage.setItem(KEY, next.id)
  await fade(() => { use(next, file); also?.() })
}

/** Someone is looking through the languages: the one pointed at downloads first, then the rest one by one */
export async function loadLangs(first: Lang) {
  for (const l of [first, ...LANGS]) await loadLang(l).catch(() => {})
}

/** ← → : the language before or after this one */
export const stepLang = (by: 1 | -1) => { const next = LANGS[LANGS.indexOf(asked) + by]; if (next) setLang(next).catch(() => {}) }

/** Puts back the language picked last time; the first page waits for it. */
export async function startLang() {
  const saved = LANGS.find(l => l.id === localStorage.getItem(KEY))
  if (saved && saved.id !== 'en') use((asked = saved), await loadLang(saved, 250).catch(() => undefined))
}

const NUMBER = /₹?\d[\d,]*(?:\.\d+)?/g
const MONTH_OR_DAY = /^(Jan|Feb|Mar|Apr|May|June?|July?|Aug|Sept?|Oct|Nov|Dec|Mon|Tue|Wed|Thu|Fri|Sat|Sun|January|February|March|April|August|September|October|November|December|(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day|AM|PM|am|pm)$/
const fill = (to: string, parts: string[]) => { let i = 0; return to.replace(/\{(\d*)\}/g, (_, n) => parts[n ? n - 1 : i++] ?? '') }

function exact(text: string) {
  const own = words!.get(text)
  if (own) return own
  const parts = text.match(NUMBER)
  const key = parts ? text.replace(NUMBER, '{}') : text
  const to = words!.get(key) ?? words!.get(key.toLowerCase())
  return to && (parts ? fill(to, parts) : to)
}

function translate(text: string): string {
  if (!/[A-Za-z]{2}/.test(text)) return text
  if (/[⌘⌥]/.test(text)) return macKeys(translate(text.replace(/⌘/g, 'Ctrl').replace(/⌥/g, 'Alt'))) // Mac and iPad key names
  const [, before, body, after] = text.match(/^(\s*)(.*?)(\s*)$/s)!
  // facts side by side ("3 items · Paid by UPI") are looked up one by one
  if (body.includes(' · ')) return before + body.split(' · ').map(tr).join(' · ') + after
  const found = exact(body.replace(/\s+/g, ' '))
  if (found) return before + found + after
  const names = body.match(/[A-Za-z]+/g)!
  if (names.every(n => MONTH_OR_DAY.test(n))) return text.replace(/[A-Za-z]+/g, n => words!.get(n) ?? n) // a date
  // a sign, number or key around it: "+ Add", "/pc", "3. Set delivery zones", "Share (L)", "Pick date (Alt C)", "New product (Alt +)"
  const [, sign, inner, end] = body.match(/^([^A-Za-z]*)(.*?)((?: \((?:(?:Ctrl|Alt|Shift) )?(?:[A-Z][a-z]{0,2}|[+←→])\))?[^A-Za-z]*)$/s)!
  const plain = inner !== body && exact(inner)
  if (plain) return before + sign + plain + end + after
  if (end.startsWith(' (') && tr(inner) !== inner) return before + sign + tr(inner) + end + after
  const near = ['', ...new Set(names)].flatMap(w => patterns.get(w) ?? []).sort((a, b) => a.rank - b.rank)
  for (const { part, re, to } of near) {
    const m = body.includes(part) && body.match(re)
    if (m) return before + fill(to, m.slice(1).map(tr)) + after
  }
  // two texts put together
  if (inner !== body && tr(inner) !== inner) return before + sign + tr(inner) + end + after
  for (const by of ['\n', '. ', ': ', ', ']) {
    if (!body.includes(by)) continue
    const parts = body.split(by), next = parts.map(tr)
    // a list the shop typed ("Black, White, Navy") stays as typed when only some of it is known
    if (by === ', ' && next.some((s, i) => s === parts[i] && /[a-z]{2}/.test(s))) continue
    if (next.some((s, i) => s !== parts[i])) return before + next.join(by) + after
  }
  return text
}

/** The text in the app's language; names and anything without a translation stay as they are. */
export function tr(text: string): string {
  if (!words) return text
  let to = done.get(text)
  if (to === undefined) {
    if (done.size > 5000) done.clear()
    done.set(text, (to = translate(text)))
  }
  return to
}

/** For a spot too tight for the usual words: the language's extra-short ones ("Quick bill|short") when it has them. */
export const trShort = (text: string) => words?.get(text + '|short') ?? tr(text)

/** Search in a list the app names itself (categories, store types…): finds it in English and in the app's language. */
export const finds = (text: string, q: string) => text.toLowerCase().includes(q) || tr(text).toLowerCase().includes(q)
