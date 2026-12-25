import { fileURLToPath } from 'node:url'
import { defineConfig, type Connect, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { POST } from './api/scan'

// '@words' makes the page's elements (src/i18n), so every text is shown in the app's language. It is our own code, but the
// React plugin lists it to be packed once like a library: that would be a second copy, which never hears of a new language.
const words: Plugin = {
  name: 'words',
  configResolved(c) { c.optimizeDeps.include = c.optimizeDeps.include?.filter(id => !id.startsWith('@words')) },
}

// Vercel runs api/scan on the live site; this does the same for a local copy, which needs it to answer an iPhone's photo line
const api: Plugin = {
  name: 'api',
  configureServer: s => { s.middlewares.use('/api/scan', serve) },
  configurePreviewServer: s => { s.middlewares.use('/api/scan', serve) },
}
const serve: Connect.NextHandleFunction = async (req, res) => {
  const parts: Buffer[] = []
  for await (const p of req) parts.push(p as Buffer)
  const r = await POST(new Request(`http://${req.headers.host}${req.originalUrl}`, { method: 'POST', body: Buffer.concat(parts), headers: { origin: req.headers.origin ?? '', host: req.headers.host ?? '' } }))
  res.statusCode = r.status
  res.end()
}

// While coding, a changed file reloads the page. Swapped in live it would run beside its old copy, and both would answer
// the keys and the phone: Esc and photos stop working until the page is reloaded. Styles still change live.
const reload: Plugin = {
  name: 'reload',
  handleHotUpdate({ file, server }) {
    if (file.endsWith('.css')) return
    server.ws.send({ type: 'full-reload' })
    return []
  },
}

export default defineConfig({
  plugins: [react({ jsxImportSource: '@words' }), words, api, reload, tailwindcss()],
  resolve: { alias: { '@words': fileURLToPath(new URL('./src/i18n', import.meta.url)) } },
  optimizeDeps: { include: ['react/jsx-runtime', 'react/jsx-dev-runtime'] },
})
