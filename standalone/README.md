# Standalone Civ5 Save Parser

A self-contained browser demo and Node.js test suite for the `.Civ5Save` binary parser.
No framework, no dependencies — just open `index.html` in a browser.

## Files

| File | Purpose |
|------|---------|
| `index.html` | Drag-and-drop save inspector, runs entirely in the browser |
| `civ5parser.js` | ES module parser — `import { parseCiv5Save } from './civ5parser.js'` |
| `civ5parser.test.mjs` | Node.js test suite (no test framework required) |

## Running the demo

Just open `index.html` directly in a browser — no server needed.

## Running tests

```bash
# Put your .Civ5Save files in standalone/saves/
mkdir -p saves
cp /path/to/your/*.Civ5Save saves/

node civ5parser.test.mjs
```

## Using the parser

```js
import { parseCiv5Save } from './civ5parser.js';

const file = document.querySelector('input[type=file]').files[0];
const buffer = await file.arrayBuffer();
const metadata = parseCiv5Save(buffer);

console.log(metadata.player.civilization);  // "Inca"
console.log(metadata.settings.difficulty);  // "Deity"
console.log(metadata.aiCivilizations);      // [{ key: "CIVILIZATION_GREECE", name: "Greece" }, ...]
```

The TypeScript version used by the Next.js app lives at `src/lib/civ5parser.ts` — same logic, typed.
