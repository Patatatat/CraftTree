# Adding a New Game or Mod Database

CraftTree uses a modular, schema-validated database architecture under `src/databases/` so additional games and mods can be plugged in without rewriting UI components.

## Adding a New Base Game

1. Create `src/databases/games/<yourGame>.js` exporting a dataset object matching `validateGameDataset` in `src/databases/schema.js`:
   - `id`, `name`, `shortName`, `tagline`, `description`, `icon`, `accentColor`
   - `defaultVersion`, `versions: [{ id, label, note }]`
   - `featuredItemId`, `sourceLabel`, `sourceHomeUrl`, `verifiedAt` (`YYYY-MM-DD`)
   - `items: []` — use a unique game prefix (e.g. `val:iron_ingot`) to avoid cross-game collisions.
   - `recipes: []` — every recipe **must** include:
     - `gameId`, `gameName`, `modId` (`null`), `modName` (`null`)
     - `itemId`, `itemName`, `outputItemId`, `outputQty`
     - `ingredients` (`[{ itemId, qty }]`), `station`, `gameVersion`
     - `sourceUrl` (valid `https://` reference), `verifiedAt` (`YYYY-MM-DD`), `verified` (`true` / `false`)
   - `starterProjects: []` — optional default projects shown on first visit.
2. Register the dataset in `GAME_DATASETS` inside `src/databases/registry.js`.
3. Add a version-aware `versions` map on any recipe whose ingredients or station changed between supported versions, or `onlyVersions: ['...']` for version-exclusive items.
4. Run `npm test` (or open `tests/browser-tests.html`) to confirm schema validity, zero broken references, and zero circular dependencies.

## Adding a Mod for an Existing Game

1. Create `src/databases/mods/<game><Mod>.js` exporting:
   - `id`, `name`, `gameId` (must match the target base game's `id`), `version`, `compatibleGameVersions`
   - `items: []` (unique mod prefix, e.g. `cal:auric_bar`, with `modId` set)
   - `recipes: []` (mod-exclusive recipes)
   - `additions: []` (mod recipes added for vanilla items that have no vanilla recipe)
   - `overrides: []` (mod modifications of vanilla recipes: `{ targetOutputItemId, station?, addIngredients?, removeIngredientIds?, sourceUrl, verifiedAt, verified, notes }`)
2. Register it in `MOD_DATASETS` inside `src/databases/registry.js`.
3. CraftTree automatically calculates and displays **Vanilla vs Mod Diffs** in both the Recipes detail modal and the Visual Crafting Tree inspector.

## Sourcing & Licensing Rules

- Never invent or guess recipe ingredients or quantities.
- Prefer openly licensed community databases, official public mod repositories, and official wikis.
- Always record `sourceUrl` and `verifiedAt`; if a recipe cannot be verified, mark `verified: false`.
- Never copy copyrighted game sprites or textures into the repository. Use CraftTree's original inline SVG icons (`src/ui/icons.js`).
