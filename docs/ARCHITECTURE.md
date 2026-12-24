# CraftTree Architecture (v2)

## Design Goals

1. **Modular official game & mod databases** — games live in `src/databases/games/` and mods live in `src/databases/mods/`, registered and merged dynamically via `src/databases/registry.js` and validated by `src/databases/schema.js`.
2. **Version & mod compatibility transparency** — every resolved recipe preserves `origin` (`vanilla`, `mod`, `mod-addition`, `mod-override`, `custom`), `versionDiff`, and `vanillaRecipe`/`diffSummary` when modified by a mod.
3. **Zero-backend reliability** — runs cleanly on static hosts (GitHub Pages) with **IndexedDB v2** (`CraftTreeDB` with `gameContexts` per-context overlays) and automatic fallback to `localStorage`.
4. **Accurate crafting math** — models multi-tier dependencies, batch yields, intermediate inventory, and surplus reuse without double counting.
5. **Security by default** — strict CSP meta policy, HTML escaping, safe JSON deserialization, and automated CI privacy scanning.

## High-Level Data Flow

```mermaid
flowchart LR
  Games["src/databases/games/*.js"] --> Registry["registry.js (resolveGameDataset)"]
  Mods["src/databases/mods/*.js"] --> Registry
  Schema["schema.js (validator)"] --> Registry
  Registry --> Store["Reactive Store (src/state/store.js)"]
  DB["IndexedDB v2 (gameContexts overlays)"] <--> Store
  Store --> Engine["Crafting Engine (calculator / graph / validator)"]
  Engine --> UI["UI Views (Games / Dashboard / Tree / Recipes / Resources / Projects)"]
```

## Module Map

- **`src/databases/schema.js`** — validates game datasets, mod datasets, all 14 required recipe provenance fields, HTTPS `sourceUrl`, `YYYY-MM-DD` `verifiedAt`, and cross-references.
- **`src/databases/registry.js`** — resolves `({ gameId, version, enabledModIds })`, computes `versionDiff` and `diffSummary` for mod overrides, and returns merged items, recipes, and starter projects.
- **`src/databases/games/`** — `minecraft.js`, `terraria.js`, `theForest.js`, `sonsOfTheForest.js`.
- **`src/databases/mods/`** — `terrariaCalamity.js` (Calamity Mod v2.2.2 verified against `CalamityTeam/CalamityModPublic`).
- **`src/storage/`** — IndexedDB v2 `gameContexts` store persisting per-game/version/mod inventory overrides, custom items, custom recipes, hidden recipe IDs, and projects without mutating official datasets.
- **`src/engine/`** — pure crafting math (`calculator.js`), 3-color DFS cycle detection & tidy layout (`graph.js`), and input/JSON validation (`validator.js`).
- **`src/ui/`** — `gamesView.js`, `dashboardView.js`, `treeView.js`, `recipesView.js`, `resourcesView.js`, `projectsView.js`, `layout.js`, `dataMenu.js`, `modal.js`, `toast.js`, `icons.js`.

For instructions on adding a new game or mod, see [ADDING_GAMES.md](./ADDING_GAMES.md).
