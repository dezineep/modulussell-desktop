// React's own element maker, with the text put into the app's language first (texts.ts).
import * as React from 'react/jsx-runtime'
import { inWords } from './texts'

type Make = typeof React.jsx
export const Fragment = React.Fragment
export const jsx: Make = (type, props, key) => React.jsx(type, inWords(type, props as Record<string, unknown>), key)
export const jsxs: Make = (type, props, key) => React.jsxs(type, inWords(type, props as Record<string, unknown>), key)
