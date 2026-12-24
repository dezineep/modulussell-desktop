// The same as jsx-runtime.ts, for `npm run dev`.
import * as React from 'react/jsx-dev-runtime'
import { inWords } from './texts'

export const Fragment = React.Fragment
export const jsxDEV: typeof React.jsxDEV = (type, props, ...rest) => React.jsxDEV(type, inWords(type, props as Record<string, unknown>), ...rest)
