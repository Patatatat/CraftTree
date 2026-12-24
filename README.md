# CraftTree

**CraftTree** is a modern, visual crafting recipe, dependency tree, resource inventory, and project planning web application pre-loaded with verified databases for **Minecraft**, **Terraria**, **Terraria: Calamity Mod**, **The Forest**, and **Sons of the Forest**.

Live site: **https://patatatat.github.io/CraftTree/**

---

## Pre-Populated Verified Game & Mod Databases

| Database | Version(s) | Coverage | Primary Source |
|---|---|---|---|
| **Minecraft** | `1.21` (Tricky Trials), `1.19` | Crafting, smelting, version-aware Netherite smithing, brewing & potions, redstone, enchanting info, 1.21 Mace/Crafter/Wind Charge | [minecraft.wiki](https://minecraft.wiki/) |
| **Terraria** | `1.4.4.9`, `1.4.3` | Bars, Zenith & Terra Blade (version-aware), Terraspark Boots, Ankh Shield, Shellphone, boss summoners | [terraria.wiki.gg](https://terraria.wiki.gg/) |
| **Terraria: Calamity Mod** | `v2.2.2` (for `1.4.4.9`) | Calamity bars/materials, Cosmic Anvil, Draedon's Forge, Exoblade, Asgardian Aegis, Auric Tesla, boss summons, QoL additions, vanilla overrides with live diffs | [CalamityModPublic](https://github.com/CalamityTeam/CalamityModPublic) |
| **The Forest** | `1.12` | Weapons, upgrades, ammo, tools, pouches, Warmsuit, armor, consumables, traps & Survival Guide structures | [The Forest Wiki](https://theforest.fandom.com/wiki/Crafting) |
| **Sons of the Forest** | `1.0` | Weapons, special arrows, 3D Printer resin costs, armor (incl. Tech Armor), consumables, traps & Guidebook structures | [sonsoftheforest.wiki.gg](https://sonsoftheforest.wiki.gg/) |

> **Accuracy & Attribution:** Every official recipe stores `gameId`, `gameName`, `modId`, `modName`, `itemId`, `itemName`, `ingredients`, `outputItemId`, `outputQty`, `station`, `gameVersion`, `sourceUrl`, `verifiedAt`, and `verified`. No copyrighted game sprites or textures are redistributed; CraftTree uses original vector icons.

---

## Key Features

- **Games & Mods Selector (`#/games`)**: Browse and switch games, pick versions (`1.21` vs `1.19`, `1.4.4.9` vs `1.4.3`), and toggle compatible mods (`Calamity Mod v2.2.2`).
- **Interactive Visual Crafting Trees (`#/tree`)**: Pan, zoom, `Fit`, auto-framing, **Left → Right** / **Top → Down** layout, branch collapse/expand, bottleneck highlighting, batch yield surplus reuse, Node Inspector stock editing, source links, and live mod/version diffs.
- **Mod & Version Compatibility Diffs**: Clear badges distinguish `Vanilla`, `Calamity Mod`, `Added by Calamity Mod`, `Modified by Calamity Mod`, and `Custom / Unverified` recipes.
- **Recipe Manager (`#/recipes`)**: Filter by station, category, origin, or multi-step complexity; clickable ingredient chips jump straight to dependency trees; built-in 3-color DFS circular dependency protection.
- **Resource & Inventory Tracking (`#/resources`)**: Per-game/version/mod persistent inventory overrides in **IndexedDB v2**, deficit calculation across all active projects, and one-click fill buttons.
- **Project Management (`#/projects`)**: Multiple concurrent projects with goals, progress bars, missing material breakdowns, and one-click crafting steps.
- **Themes & Backup**: **Obsidian Forge (Dark)** / **Parchment Blueprint (Light)** themes, mobile responsive layout, and validated JSON export/import.

---

## Local Development

### Using Node.js (Cross-platform)
```bash
git clone https://github.com/Patatatat/CraftTree.git
cd CraftTree
npm run dev
npm test
npm run audit:privacy
```

### Using Windows PowerShell (zero dependencies)
```powershell
git clone https://github.com/Patatatat/CraftTree.git
cd CraftTree
.\scripts\dev-server.ps1
```
Open `http://127.0.0.1:4173/` (or `http://127.0.0.1:4173/tests/browser-tests.html` for the in-browser test suite).

---

## Adding More Games or Mods

See [docs/ADDING_GAMES.md](./docs/ADDING_GAMES.md) for the modular dataset schema, mod override format, and validation steps. See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for the full system overview.

---

## Environment Variables & Security

CraftTree is a standalone local-first web application requiring **no secrets or backend credentials**. Optional placeholders are documented in `.env.example`.

- Strict Content Security Policy (`default-src 'self'`).
- HTML output escaping via `escapeHtml()` and prototype-pollution stripping on JSON imports.
- Automated CI privacy audit (`scripts/privacy-audit.mjs`) runs before every GitHub Pages deployment.

## License

MIT
