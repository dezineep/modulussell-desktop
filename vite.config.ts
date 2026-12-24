import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// '@words' makes the page's elements (src/i18n), so every text is shown in the app's language. It is our own code, but the
// React plugin lists it to be packed once like a library: that would be a second copy, which never hears of a new language.
const words: Plugin = {
  name: 'words',
  configResolved(c) { c.optimizeDeps.include = c.optimizeDeps.include?.filter(id => !id.startsWith('@words')) },
}

export default defineConfig({
  plugins: [react({ jsxImportSource: '@words' }), words, tailwindcss()],
  resolve: { alias: { '@words': fileURLToPath(new URL('./src/i18n', import.meta.url)) } },
  optimizeDeps: { include: ['react/jsx-runtime', 'react/jsx-dev-runtime'] },
})
