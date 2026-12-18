# Sell desktop prototype: start here

A clickable React copy of the Sell desktop web app. The Figma design is in file `FBuShw2V6BDtlsMePanuS7`, page "Sell Web App Version".

Before any task, read these files in order:
1. `docs/01_SELL_CONTEXT.md`: the product, business rules, house style, and how the owner works
2. `docs/02_FIGMA_VS_REACT_GAPS.md`: what's designed in Figma but not built yet, in priority order
3. `docs/03_CODE_GUIDELINES.md`: tokens, shared primitives, code rules, and the definition of done
4. `docs/04_FIGMA_WORKFLOW.md`: how to work in the Figma file (section ids, rules, `use_figma` tips)

Rules you must never break:
- Figma is the source of truth. Desktop matches mobile in content, and no feature exists only on desktop.
- Use spacing of 4, 8, 16, 24 or 32 only. Use tokens instead of hex values. Use one shared primitive per UI element.
- Use Hugeicons only. Razorpay is the only payment provider. Show a UPI ID, never a bank account number. Don't add a Call button.
- Run with `npm run dev` on port 5560. `npm run build` must pass.
- After building something, update `docs/02_FIGMA_VS_REACT_GAPS.md`.

The older notes (`GEMINI.md`, `BUILD_NOTES.md`, `README.md`, `HANDOFF_*`) are history. Where they disagree with `docs/`, follow `docs/`.
