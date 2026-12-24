import { escapeHtml } from '../engine/validator.js';
import { icon } from './icons.js';

export function renderAppShell(state) {
  const activeProjectsCount = state.projects.filter((p) => p.status !== 'completed').length;
  const isLight = state.settings.theme === 'light';
  const ctx = state.gameContext;
  const modActive = (ctx.enabledModIds || []).length > 0;

  const navItems = [
    { id: 'games', label: 'Games & Mods', icon: 'spark', badge: 5 },
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard', badge: null },
    { id: 'tree', label: 'Crafting Tree', icon: 'tree', badge: null },
    { id: 'recipes', label: 'Recipes', icon: 'recipes', badge: state.recipes.length },
    { id: 'resources', label: 'Resources', icon: 'resources', badge: state.items.length },
    { id: 'projects', label: 'Projects', icon: 'projects', badge: activeProjectsCount },
  ];

  const dbConnected = Boolean(state.health?.connected);
  const dbDriver = escapeHtml(state.health?.driver || 'IndexedDB');
  const dbText = dbConnected ? `${dbDriver} · Connected` : 'Storage Offline';

  return `
    <div class="sidebar-backdrop" data-action="close-drawer"></div>
    <aside class="sidebar" aria-label="Primary navigation">
      <a href="#/dashboard" class="brand">
        <span class="brand-mark">
          <img src="./assets/favicon.svg" alt="" width="36" height="36" />
        </span>
        <span class="brand-text">
          <span class="brand-name">CraftTree</span>
          <span class="brand-tag">Official Game Databases</span>
        </span>
      </a>

      <div class="nav-section-label">Workspace</div>
      <nav class="nav-list">
        ${navItems
          .map(
            (item) => `
          <a
            href="#/${item.id}"
            class="nav-link ${state.route === item.id ? 'active' : ''}"
            data-nav="${item.id}"
            ${state.route === item.id ? 'aria-current="page"' : ''}
          >
            <span class="nav-link-main">
              ${icon(item.icon, 'icon')}
              <span>${escapeHtml(item.label)}</span>
            </span>
            ${item.badge !== null ? `<span class="nav-badge">${item.badge}</span>` : ''}
          </a>
        `,
          )
          .join('')}
      </nav>

      <div class="sidebar-footer">
        <div class="preset-pill">
          <span class="preset-pill-label">Active Database</span>
          <span class="preset-pill-name">${escapeHtml(ctx.shortName || ctx.gameName)}</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
            ${
              ctx.versions?.length > 1
                ? `<select id="sidebar-version-select" class="select" style="min-height:28px;padding:2px 6px;font-size:11.5px" aria-label="Select game version">
                    ${ctx.versions
                      .map(
                        (v) =>
                          `<option value="${escapeHtml(v.id)}" ${v.id === ctx.version ? 'selected' : ''}>v${escapeHtml(v.id)}</option>`,
                      )
                      .join('')}
                  </select>`
                : `<span class="badge mono">v${escapeHtml(ctx.version)}</span>`
            }
            ${
              ctx.availableMods?.length > 0
                ? ctx.availableMods
                    .map((mod) => {
                      const on = (ctx.enabledModIds || []).includes(mod.id);
                      return `<button type="button" class="btn btn-sm ${on ? 'btn-danger' : ''}" style="height:26px;font-size:11px;padding:0 8px" data-toggle-mod="${escapeHtml(mod.id)}">
                        ${on ? '✓ ' : '+ '}${escapeHtml(mod.name)}
                      </button>`;
                    })
                    .join('')
                : ''
            }
          </div>
          ${
            modActive
              ? `<span class="muted" style="font-size:10.5px;margin-top:4px">Mod compatibility active · Overrides labeled</span>`
              : ''
          }
        </div>
        <button type="button" class="btn btn-sm" data-action="open-data-menu">
          ${icon('download', 'icon icon-sm')}
          <span>Export / Reset</span>
        </button>
      </div>
    </aside>

    <div class="main-column">
      <header class="topbar">
        <div class="topbar-left">
          <button type="button" class="btn btn-icon menu-toggle" data-action="toggle-drawer" aria-label="Open navigation menu">
            ${icon('menu', 'icon')}
          </button>
          <div class="search-box">
            <span class="search-box-icon">${icon('search', 'icon icon-sm')}</span>
            <input
              type="search"
              id="global-search-input"
              class="search-input"
              placeholder="Search ${escapeHtml(ctx.shortName)} recipes &amp; items…"
              value="${escapeHtml(state.globalSearch)}"
              aria-label="Search recipes and resources"
            />
            <span class="search-kbd" aria-hidden="true">/</span>
          </div>
        </div>
        <div class="topbar-right">
          <a href="#/games" class="btn btn-sm context-pill-btn" title="Switch game or mod database">
            <span class="mono" style="font-weight:600">${escapeHtml(ctx.shortName)} ${escapeHtml(ctx.version)}</span>
            ${modActive ? `<span class="badge badge-missing" style="font-size:10px;padding:1px 6px">+${ctx.activeMods[0].name.split(' ')[0]}</span>` : ''}
          </a>
          <div class="db-status-pill" title="Database persistence status (${state.health?.recordCount ?? 0} saved game contexts, ${state.health?.latencyMs ?? 0}ms)">
            <span class="db-dot ${dbConnected ? '' : 'offline'}"></span>
            <span class="db-label-text">${dbText}</span>
          </div>
          <button
            type="button"
            class="btn btn-icon"
            data-action="toggle-theme"
            title="Switch to ${isLight ? 'dark' : 'light'} theme"
            aria-label="Switch to ${isLight ? 'dark' : 'light'} theme"
          >
            ${icon(isLight ? 'moon' : 'sun', 'icon')}
          </button>
          <button type="button" class="btn btn-primary" data-action="new-recipe">
            ${icon('plus', 'icon icon-sm')}
            <span class="btn-label-desktop">New Recipe</span>
          </button>
        </div>
      </header>
      <main id="view-container" class="page-content ${state.route === 'tree' ? 'tree-mode' : ''}" tabindex="-1"></main>
    </div>
  `;
}
