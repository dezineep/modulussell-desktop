// Packs the real BUY app (its own repository, never changed here) into public/buy, so Sell can run it inside a phone.
// Run again after the BUY app changes:  npm run buy   (BUY_APP=<folder> when it lives somewhere else)
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { build } from 'vite'
import { CHANGES } from './changes.mjs'

const here = dirname(fileURLToPath(import.meta.url)), sell = resolve(here, '../..'), out = resolve(sell, 'public/buy')
const buy = resolve(process.env.BUY_APP ?? resolve(sell, '../../BUY Landing Page/buy-app')).replaceAll('\\', '/')
if (!existsSync(`${buy}/src/App.jsx`)) throw new Error(`BUY app not found in ${buy}. Set BUY_APP to its folder.`)

const adapt = {
  name: 'sell-changes', enforce: 'pre',
  transform(code, id) {
    const file = id.replaceAll('\\', '/').split('?')[0]
    const own = file.startsWith(here.replaceAll('\\', '/'))
    if (!own && !file.startsWith(`${buy}/src/`)) return
    code = code.replaceAll('\r\n', '\n')
    for (const [from, to, times = 1] of (!own && CHANGES[file.slice(buy.length + 5)]) || []) {
      const found = typeof from === 'string' ? code.split(from).length - 1 : (code.match(from) ?? []).length
      if (times === '+' ? !found : found !== times) throw new Error(`The BUY app changed: "${from}" found ${found}× in ${file}`)
      code = code.replaceAll(from, typeof to === 'function' || from instanceof RegExp ? to : () => to)
    }
    return code.replace(/(['"`(])\/assets\//g, '$1/buy/assets/')
  },
}

await build({
  configFile: false, root: here, base: '/buy/', publicDir: false, logLevel: 'warn', plugins: [adapt, react()],
  resolve: { alias: { '@buy': `${buy}/src`, '@sell': resolve(sell, 'src'), '@here': here, react: `${buy}/node_modules/react`, 'react-dom': `${buy}/node_modules/react-dom` } },
  build: { outDir: out, assetsDir: 'app', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
// the category photos of the demo shop only: a real shop brings its own
cpSync(`${buy}/public/assets`, `${out}/assets`, { recursive: true, filter: p => !/[\\/]cats[\\/](?!fashion)|cashfree|[\\/]v2[\\/](more[\\/](?!ic-close)|addr|login|refunds?([\\/]|$))|figma[\\/]next|[\\/]m17[\\/](?!arrow-right)/.test(p) })
cpSync(resolve(sell, 'public/figma/d8b00de8-ec40-4787-80f7-4b02026d4253.svg'), `${out}/assets/pay/razorpay-logo.svg`)
if (readdirSync(`${out}/app`).some(f => /cashfree/i.test(readFileSync(`${out}/app/${f}`, 'utf8')))) throw new Error('Cashfree is still named')
if (spawnSync('python', [resolve(here, 'images.py'), `${out}/assets`], { stdio: 'inherit' }).status !== 0) console.warn('Photos kept at full size: needs Python with Pillow')
console.log('BUY app packed into public/buy')
