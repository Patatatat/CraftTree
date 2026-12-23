# CraftTree

**CraftTree** is a modern, visual crafting recipe, dependency tree, resource inventory, and project planning web application for games.

Built as a fast, zero-backend, local-first web app powered by **IndexedDB** persistence, **CraftTree** runs directly in any modern browser—no installation or paid API required.

---

## Key Features

- **Interactive Visual Crafting Trees**
  - Explore multi-tier dependency blueprints with smooth pan, zoom, and fit-to-view controls.
  - Switch between **Left → Right** and **Top → Down** layouts.
  - Expand and collapse individual branches with hidden-descendant count badges.
  - Color-coded status edges and nodes (`In Stock`, `Ready`, `Partial`, `Missing`) plus bottleneck highlighting.
  - Live **Node Inspector** panel to adjust inventory stock, inspect recipe steps, and immediately recalculate the entire tree.
  - Automatic **batch yield ceiling & surplus reuse** across sibling branches so shared components are never double-counted.

- **Crafting Recipes Management**
  - Create, edit, duplicate, and delete recipes with dynamic ingredients, batch outputs, stations, craft times, categories, and multi-step instructions.
  - Search and filter by station, category, or multi-step complexity.
  - Built-in **3-color DFS circular dependency detector** that prevents invalid crafting loops with exact cycle path feedback.

- **Resource & Inventory Tracking**
  - Track owned quantities with fast `-1 / input / +1 / +10` steppers and one-click deficit fill buttons.
  - Automatically aggregates total raw material demands and deficits across all active projects.

- **Multi-Project Management**
  - Run multiple simultaneous crafting projects with multiple item goals each.
  - Track blended completion progress, remaining base materials, and execute one-click **"Craft"** steps that automatically update inventory and project progress.

- **Polished Experience & Data Portability**
  - Bespoke **Obsidian Forge (Dark)** and **Parchment Blueprint (Light)** themes.
  - Fully responsive layout across desktop, tablet, and mobile devices.
  - Export/import workspace JSON backups (with strict schema and prototype-pollution validation).
  - Switch between starter presets (**Aetherworks & Ironhearth**, **Timber & Alchemy**) or a blank workspace.

---

## Architecture

CraftTree uses clean, modular **Vanilla ES Modules** with zero runtime dependencies and zero build step:

```text
CraftTree/
├── index.html                    # Semantic shell, CSP policy, relative asset links
├── manifest.webmanifest          # PWA manifest (relative paths for subpath hosting)
├── assets/
│   └── favicon.svg               # Bespoke geometric crafting-node emblem
├── src/
│   ├── config/env.js             # Runtime defaults (no secrets)
│   ├── engine/
│   │   ├── calculator.js         # Recursive crafting plan, stock pool, projects
│   │   ├── graph.js              # Cycle detection, tier depth, tidy tree layout
│   │   └── validator.js          # Input sanitization, HTML escaping, JSON validation
│   ├── storage/
│   │   ├── database.js           # IndexedDB (CraftTreeDB) + localStorage fallback
│   │   └── repository.js         # CRUD, presets, export/import, health check
│   ├── data/
│   │   └── seedData.js           # Original starter crafting packs
│   ├── state/
│   │   └── store.js              # Reactive application store & actions
│   ├── styles/                   # Design tokens, base, layout, components, tree CSS
│   └── ui/                       # Modular views (Dashboard, Tree, Recipes, Resources, Projects)
├── tests/
│   ├── engine.test.mjs           # Node.js unit test suite (node:test)
│   └── browser-tests.html        # Zero-dependency in-browser test runner
├── scripts/
│   ├── dev-server.mjs            # Cross-platform Node.js static dev server
│   ├── dev-server.ps1            # Windows PowerShell static dev server
│   └── privacy-audit.mjs         # Automated secrets & personal info scanner
└── .github/workflows/
    └── deploy.yml                # CI verify (tests + privacy audit) & GitHub Pages deploy
```

For deeper technical details, see [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

---

## Local Installation & Setup

### Prerequisites
Any modern web browser, plus **either** Node.js 20+ **or** Windows PowerShell 5.1+.

### Option A: Using Node.js (Cross-platform)
```bash
git clone https://github.com/Patatatat/CraftTree.git
cd CraftTree
npm run dev
```
Open `http://127.0.0.1:4173/` in your browser.

### Option B: Using PowerShell (Windows, zero dependencies)
```powershell
git clone https://github.com/Patatatat/CraftTree.git
cd CraftTree
.\scripts\dev-server.ps1
```
Open `http://127.0.0.1:4173/` in your browser.

---

## Environment Variables

CraftTree is a standalone client-side web application and requires **no secrets or backend credentials** to run or deploy. An optional template is provided in `.env.example` for tooling/future integrations:

| Variable | Purpose | Default |
|---|---|---|
| `CRAFTTREE_APP_ENV` | Runtime mode (`development` \| `production`) | `production` |
| `CRAFTTREE_STORAGE_DRIVER` | Client persistence driver (`indexeddb` \| `localstorage`) | `indexeddb` |
| `CRAFTTREE_API_BASE_URL` | Optional future sync API endpoint | *(empty)* |
| `CRAFTTREE_API_KEY` | Placeholder for optional external API key | *(placeholder only)* |

Never commit a real `.env` file or secret values. `.env` files are excluded via `.gitignore`.

---

## Running Tests & Privacy Audit

### With Node.js
```bash
npm test              # Runs unit tests in tests/engine.test.mjs
npm run audit:privacy # Scans project files for secrets or personal information
```

### In Browser (No Node.js required)
Start a local dev server and visit:
`http://127.0.0.1:4173/tests/browser-tests.html`

---

## Deployment & Future Updates

CraftTree deploys automatically to **GitHub Pages** using GitHub Actions (`.github/workflows/deploy.yml`).

Every push to `main`:
1. Runs the `verify` job (`node --test tests/engine.test.mjs` and `node scripts/privacy-audit.mjs`).
2. Stages only public web assets (`index.html`, `manifest.webmanifest`, `assets/`, `src/`) into `_site/`.
3. Publishes the artifact to GitHub Pages.

### Updating the Live Site
```bash
git add .
git commit -m "Describe your update"
git push origin main
```
GitHub Actions automatically verifies and redeploys CraftTree to:
`https://patatatat.github.io/CraftTree/`

---

## Security & Privacy

- Strict Content Security Policy (`default-src 'self'`, `object-src 'none'`, `base-uri 'self'`).
- All user-supplied text rendered in HTML templates is escaped via `escapeHtml()`.
- Imported JSON workspace files are strictly validated and stripped of `__proto__`, `constructor`, and `prototype` keys.
- All data remains in the user's own browser storage (`IndexedDB`).
- Automated CI privacy audit blocks publishing sensitive paths, emails, IPs, or tokens.

## License

MIT
