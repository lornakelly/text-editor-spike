# Monaco × Shadow DOM - editor spike

A small spike proving that **Monaco Editor works inside a Shadow DOM**

## What this proves

- Monaco renders **inside** a shadow root, fully styled
- Autocomplete **suggest widget** renders inside the shadow root
- Validation **squiggles** render inside the shadow root
- Works in a **LitElement** host (QF's exact shape)
- Intellisense driven by a **Web Worker** (the language-service channel)
- Host/app styles **do not leak** into the shadow root


## Running locally

Prereqs: Node ≥ 20, pnpm (`npm i -g pnpm`).

```bash
pnpm install
pnpm dev
```
