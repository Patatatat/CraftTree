# CraftTree Architecture

## Design Goals

1. **Zero-backend reliability** — runs cleanly on static hosts (GitHub Pages) with real structured persistence via **IndexedDB** (`CraftTreeDB`) and automatic fallback to `localStorage`.
2. **Accurate crafting math** — models multi-tier dependencies, batch yields, intermediate inventory, and surplus reuse without double counting.
3. **Subpath portability** — uses strictly relative paths (`./src/...`, `./assets/...`) and hash routing (`#/dashboard`, `#/tree`, `#/recipes`, `#/resources`, `#/projects`) so the app works equally well at `/` or `/CraftTree/`.
4. **Security by default** — strict CSP meta policy, output escaping, safe JSON deserialization, and automated privacy scanning in CI.

## High-Level Data Flow

```mermaid
flowchart LR
  UI["UI Views (Dashboard / Tree / Recipes / Resources / Projects)"] --> Store["Reactive State Store (src/state/store.js)"]
  Store --> Engine["Pure Crafting Engine (calculator / graph / validator)"]
  Store --> Repo["Storage Repository (src/storage/repository.js)"]
  Repo --> DB["IndexedDB: CraftTreeDB (localStorage fallback)"]
  Engine --> UI
  Store --> UI
```

## Module Responsibilities

### Engine Layer (`src/engine/`) — Pure, Framework-Free
- **`validator.js`**
  - `escapeHtml`, `sanitizeText`, `clampQty`
  - `validateItem`, `validateRecipe`, `validateProject`
  - `validateWorkspacePayload` with recursive prototype-pollution key stripping (`__proto__`, `constructor`, `prototype`).
- **`graph.js`**
  - `detectCycle(recipes, candidateRecipe)` — 3-color DFS returning exact cycle path.
  - `getRecipeDepth(itemId, recipesByOutput)` — memoized maximum dependency tier (0 = raw).
  - `computeTreeLayout(rootNode, options)` — tidy hierarchical layout supporting both `horizontal` (Left→Right) and `vertical` (Top→Down) modes without node overlap.
- **`calculator.js`**
  - `calculateCraftingPlan({ targets, items, recipes, useInventory })` — clones owned inventory into a virtual stock pool, expands dependencies recursively, handles batch yields (`Math.ceil(toAcquire / outputQty)`), returns surplus units to the virtual pool for sibling branches, tracks raw deficits, and produces topologically sorted crafting stages.
  - `canCraftRecipe` / `applyCraftToInventory` — validates and calculates atomic inventory deltas.
  - `calculateProjectMetrics` / `calculateGlobalDeficits` — aggregates progress and remaining resource needs across multiple concurrent projects.

### Storage Layer (`src/storage/`)
- **`database.js`** — manages `CraftTreeDB` (v1) with object stores `items`, `recipes`, `projects`, and `meta`. Falls back seamlessly to `localStorage` if IndexedDB is blocked. Exposes `checkDatabaseHealth()` for live status reporting.
- **`repository.js`** — typed persistence APIs, first-run seeding, preset loading, workspace clearing, and JSON backup export/import.

### UI Layer (`src/ui/` & `src/styles/`)
- Themeable CSS variable architecture (`tokens.css`) implementing **Obsidian Forge** (dark) and **Parchment Blueprint** (light).
- Signature interactive tree canvas (`treeView.js`) combining an SVG cubic-Bezier connector layer with positioned HTML node cards, pointer-based panning, scroll/button zoom, fit-to-view, branch collapse/expand, and a live Node Inspector.

## CI/CD Pipeline

`.github/workflows/deploy.yml` runs on every push to `main`:
1. **`verify` job** — runs `node --test tests/engine.test.mjs` and `node scripts/privacy-audit.mjs` on Node 22.
2. **`deploy` job** — copies only public static runtime files (`index.html`, `manifest.webmanifest`, `assets/`, `src/`) into `_site/` and publishes them to GitHub Pages.
