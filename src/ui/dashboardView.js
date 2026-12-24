import { escapeHtml } from '../engine/validator.js';
import {
  calculateProjectMetrics,
  calculateGlobalDeficits,
} from '../engine/calculator.js';
import { getRecipeDepth, buildRecipesByOutputMap } from '../engine/graph.js';
import { listGames } from '../databases/registry.js';
import { adjustItemStock, openItemInTree, selectGame } from '../state/store.js';
import { openDataManagementModal } from './dataMenu.js';
import { showToast } from './toast.js';
import { icon } from './icons.js';

function renderMiniTreeSvg(featuredName) {
  const safe = escapeHtml(featuredName || 'Target');
  return `
    <svg class="mini-tree-preview" viewBox="0 0 420 154" role="img" aria-label="Preview crafting tree diagram">
      <path d="M108 77 C140 77 140 36 172 36" fill="none" stroke="var(--status-craftable)" stroke-width="2" />
      <path d="M108 77 H172" fill="none" stroke="var(--status-satisfied)" stroke-width="2" />
      <path d="M108 77 C140 77 140 118 172 118" fill="none" stroke="var(--status-missing)" stroke-width="2" stroke-dasharray="5 4" />
      <path d="M278 36 C302 36 302 26 322 26" fill="none" stroke="var(--status-satisfied)" stroke-width="1.6" />
      <path d="M278 36 C302 36 302 52 322 52" fill="none" stroke="var(--status-partial)" stroke-width="1.6" />
      <path d="M278 118 C302 118 302 106 322 106" fill="none" stroke="var(--status-missing)" stroke-width="1.6" stroke-dasharray="4 3" />
      <path d="M278 118 C302 118 302 132 322 132" fill="none" stroke="var(--status-satisfied)" stroke-width="1.6" />

      <rect x="12" y="54" width="96" height="46" rx="9" fill="var(--bg-surface)" stroke="var(--accent-primary)" stroke-width="2" />
      <text x="60" y="75" text-anchor="middle" fill="var(--text-primary)" font-size="9.5" font-weight="700" font-family="var(--font-display)">${safe.slice(0, 14)}</text>
      <text x="60" y="90" text-anchor="middle" fill="var(--accent-primary)" font-size="8.5" font-family="var(--font-mono)">Root Goal</text>

      <rect x="172" y="18" width="106" height="36" rx="8" fill="var(--bg-surface)" stroke="var(--status-craftable)" stroke-width="1.5" />
      <text x="225" y="40" text-anchor="middle" fill="var(--text-primary)" font-size="10" font-weight="600">Sub-Component</text>

      <rect x="172" y="59" width="106" height="36" rx="8" fill="var(--bg-surface)" stroke="var(--status-satisfied)" stroke-width="1.5" />
      <text x="225" y="81" text-anchor="middle" fill="var(--text-primary)" font-size="10" font-weight="600">Refined Part</text>

      <rect x="172" y="100" width="106" height="36" rx="8" fill="var(--bg-surface)" stroke="var(--status-missing)" stroke-width="1.5" />
      <text x="225" y="122" text-anchor="middle" fill="var(--text-primary)" font-size="10" font-weight="600">Boss / Rare Drop</text>

      <rect x="322" y="16" width="84" height="20" rx="5" fill="var(--bg-surface-muted)" stroke="var(--border-default)" />
      <text x="364" y="29" text-anchor="middle" fill="var(--text-secondary)" font-size="8.5" font-family="var(--font-mono)">Raw Ore</text>
      <rect x="322" y="42" width="84" height="20" rx="5" fill="var(--bg-surface-muted)" stroke="var(--border-default)" />
      <text x="364" y="55" text-anchor="middle" fill="var(--text-secondary)" font-size="8.5" font-family="var(--font-mono)">Fuel / Bar</text>
      <rect x="322" y="96" width="84" height="20" rx="5" fill="var(--bg-surface-muted)" stroke="var(--border-default)" />
      <text x="364" y="109" text-anchor="middle" fill="var(--text-secondary)" font-size="8.5" font-family="var(--font-mono)">Deficit</text>
      <rect x="322" y="122" width="84" height="20" rx="5" fill="var(--bg-surface-muted)" stroke="var(--border-default)" />
      <text x="364" y="135" text-anchor="middle" fill="var(--text-secondary)" font-size="8.5" font-family="var(--font-mono)">In Stock</text>
    </svg>
  `;
}

export function renderDashboardView(container, state, { onOpenNewRecipe, onOpenNewProject }) {
  const ctx = state.gameContext;
  const games = listGames();
  const recipesByOutput = buildRecipesByOutputMap(state.recipes);
  const activeProjects = state.projects.filter((p) => p.status !== 'completed');
  const globalDeficits = calculateGlobalDeficits(state.projects, state.items, state.recipes);
  const verifiedCount = state.recipes.filter((r) => r.verified).length;
  const modOverrides = state.recipes.filter((r) => r.origin === 'mod-override').length;

  const projectRows = activeProjects.slice(0, 4).map((proj) => ({
    proj,
    metrics: calculateProjectMetrics(proj, state.items, state.recipes),
  }));

  let maxTier = 0;
  for (const r of state.recipes) {
    const d = getRecipeDepth(r.outputItemId, recipesByOutput);
    if (d > maxTier) maxTier = d;
  }
  const featuredItem =
    state.items.find((i) => i.id === ctx.featuredItemId) || state.items[0] || null;
  const readyStepsTotal = projectRows.reduce((acc, row) => acc + row.metrics.readySteps.length, 0);

  container.innerHTML = `
    <div class="view-enter">
      <div class="page-header">
        <div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <h1 class="page-title">${escapeHtml(ctx.gameName)}</h1>
            <span class="badge mono">v${escapeHtml(ctx.version)}</span>
            ${(ctx.activeMods || [])
              .map(
                (m) =>
                  `<span class="badge badge-missing">+ ${escapeHtml(m.name)} v${escapeHtml(m.version)}</span>`,
              )
              .join('')}
          </div>
          <p class="page-subtitle">
            ${verifiedCount} verified recipes loaded from <a href="${escapeHtml(ctx.sourceHomeUrl)}" target="_blank" rel="noopener noreferrer" class="source-link">${escapeHtml(ctx.sourceLabel)}</a> · Last verified <span class="mono">${escapeHtml(ctx.verifiedAt)}</span>.
          </p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn" data-dash-data>
            ${icon('download', 'icon icon-sm')}
            <span>Export / Reset</span>
          </button>
          <button type="button" class="btn" data-dash-new-project>
            ${icon('projects', 'icon icon-sm')}
            <span>New Project</span>
          </button>
          <button type="button" class="btn btn-primary" data-dash-new-recipe>
            ${icon('plus', 'icon icon-sm')}
            <span>New Recipe</span>
          </button>
        </div>
      </div>

      <div class="quick-game-bar" role="region" aria-label="Quick game switcher">
        <span class="muted" style="font-size:12px;font-weight:600">Switch Game:</span>
        ${games
          .map(
            (g) => `<button type="button" class="chip ${ctx.gameId === g.id && !ctx.enabledModIds?.length ? 'active' : ''}" data-quick-game="${escapeHtml(g.id)}" data-mods="">${escapeHtml(g.shortName)}</button>`,
          )
          .join('')}
        <button type="button" class="chip ${ctx.gameId === 'terraria' && ctx.enabledModIds?.includes('calamity') ? 'active' : ''}" data-quick-game="terraria" data-mods="calamity" data-ver="1.4.4.9">
          Terraria: Calamity Mod
        </button>
        <a href="#/games" class="btn btn-ghost btn-sm" style="margin-left:auto">All Databases →</a>
      </div>

      <section class="kpi-grid" aria-label="Workspace metrics">
        <div class="card kpi-card">
          <div class="kpi-top">
            <span>Recipes Loaded</span>
            <span class="kpi-icon-wrap">${icon('recipes', 'icon icon-sm')}</span>
          </div>
          <div class="kpi-value">${state.recipes.length}</div>
          <div class="kpi-meta">${verifiedCount} verified · Tier ${maxTier} max${modOverrides ? ` · ${modOverrides} mod diff` : ''}</div>
        </div>

        <div class="card kpi-card">
          <div class="kpi-top">
            <span>Tracked Items</span>
            <span class="kpi-icon-wrap sky">${icon('resources', 'icon icon-sm')}</span>
          </div>
          <div class="kpi-value">${state.items.length}</div>
          <div class="kpi-meta">${state.items.filter((i) => i.owned > 0).length} currently in inventory</div>
        </div>

        <div class="card kpi-card">
          <div class="kpi-top">
            <span>Active Projects</span>
            <span class="kpi-icon-wrap jade">${icon('projects', 'icon icon-sm')}</span>
          </div>
          <div class="kpi-value">${activeProjects.length}</div>
          <div class="kpi-meta">${readyStepsTotal} craft step${readyStepsTotal === 1 ? '' : 's'} ready now</div>
        </div>

        <div class="card kpi-card">
          <div class="kpi-top">
            <span>Resource Deficit</span>
            <span class="kpi-icon-wrap coral">${icon('alert', 'icon icon-sm')}</span>
          </div>
          <div class="kpi-value">${globalDeficits.totalDeficitUnits}</div>
          <div class="kpi-meta">${globalDeficits.deficits.length} bottleneck material${globalDeficits.deficits.length === 1 ? '' : 's'}</div>
        </div>
      </section>

      <div class="dashboard-grid">
        <div class="list-stack" style="gap:18px">
          <section class="card spotlight-card">
            <div class="card-header">
              <div>
                <h2 class="card-title">${icon('tree', 'icon icon-sm')} Visual Crafting Tree</h2>
                <p class="muted" style="font-size:12.5px;margin-top:3px">
                  ${
                    featuredItem
                      ? `Explore the verified dependency tree for <strong>${escapeHtml(featuredItem.name)}</strong> in ${escapeHtml(ctx.shortName)}.`
                      : 'Create a recipe to generate an interactive dependency tree.'
                  }
                </p>
              </div>
              ${
                featuredItem
                  ? `<button type="button" class="btn btn-primary btn-sm" data-open-tree="${escapeHtml(featuredItem.id)}">
                      <span>Open Tree</span>
                      ${icon('arrowRight', 'icon icon-sm')}
                    </button>`
                  : `<button type="button" class="btn btn-primary btn-sm" data-dash-new-recipe>Add Recipe</button>`
              }
            </div>
            ${renderMiniTreeSvg(featuredItem?.name)}
          </section>

          <section class="card">
            <div class="card-header">
              <h2 class="card-title">${icon('projects', 'icon icon-sm')} Active Projects</h2>
              <a href="#/projects" class="btn btn-ghost btn-sm">View all</a>
            </div>
            ${
              projectRows.length === 0
                ? `<div class="empty-state" style="padding:28px 16px">
                    <p>No active crafting projects yet. Create a goal to track required materials and progress.</p>
                    <button type="button" class="btn btn-primary btn-sm" data-dash-new-project>Create Project</button>
                  </div>`
                : `<div class="list-stack">
                    ${projectRows
                      .map(
                        ({ proj, metrics }) => `
                      <div class="list-row" style="flex-direction:column;align-items:stretch;gap:8px">
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
                          <div style="min-width:0">
                            <div style="font-weight:600">${escapeHtml(proj.name)}</div>
                            <div class="muted" style="font-size:12px">
                              ${proj.goals.length} goal${proj.goals.length === 1 ? '' : 's'} ·
                              ${metrics.totalDeficitUnits > 0 ? `${metrics.totalDeficitUnits} units short` : 'All materials stocked'}
                            </div>
                          </div>
                          <span class="badge ${metrics.progressPct >= 100 ? 'badge-satisfied' : metrics.totalDeficitUnits === 0 ? 'badge-craftable' : 'badge-partial'} mono">
                            ${metrics.progressPct}%
                          </span>
                        </div>
                        <div class="progress-track">
                          <div class="progress-fill ${metrics.progressPct >= 100 ? 'satisfied' : metrics.totalDeficitUnits === 0 ? 'craftable' : ''}" style="width:${metrics.progressPct}%"></div>
                        </div>
                      </div>
                    `,
                      )
                      .join('')}
                  </div>`
            }
          </section>
        </div>

        <div class="list-stack" style="gap:18px">
          <section class="card">
            <div class="card-header">
              <h2 class="card-title">${icon('alert', 'icon icon-sm')} Top Resource Bottlenecks</h2>
              <a href="#/resources" class="btn btn-ghost btn-sm">Inventory</a>
            </div>
            ${
              globalDeficits.deficits.length === 0
                ? `<div class="list-row" style="justify-content:flex-start;gap:10px">
                    <span class="badge badge-satisfied">${icon('check', 'icon icon-sm')} Stocked</span>
                    <span class="secondary" style="font-size:13px">All active project resources are covered by inventory!</span>
                  </div>`
                : `<div class="list-stack">
                    ${globalDeficits.deficits
                      .slice(0, 7)
                      .map(
                        (entry) => `
                      <div class="list-row">
                        <div style="min-width:0">
                          <div style="font-weight:600">${escapeHtml(entry.name)}</div>
                          <div class="muted mono" style="font-size:11.5px">
                            Have ${entry.owned} / Need ${entry.totalNeeded} · <span style="color:var(--status-missing)">Short ${entry.deficit}</span>
                          </div>
                        </div>
                        <div style="display:flex;gap:5px">
                          <button type="button" class="btn btn-sm" data-quick-add="${escapeHtml(entry.itemId)}" data-amount="5">+5</button>
                          <button type="button" class="btn btn-success btn-sm" data-quick-fill="${escapeHtml(entry.itemId)}" data-amount="${entry.deficit}">Fill</button>
                        </div>
                      </div>
                    `,
                      )
                      .join('')}
                  </div>`
            }
          </section>

          <section class="card">
            <div class="card-header">
              <h2 class="card-title">${icon('clock', 'icon icon-sm')} Key Progression Recipes</h2>
              <a href="#/recipes" class="btn btn-ghost btn-sm">Browse all</a>
            </div>
            <div class="list-stack">
              ${state.recipes
                .slice(-5)
                .reverse()
                .map((recipe) => {
                  const item = state.items.find((i) => i.id === recipe.outputItemId);
                  const depth = getRecipeDepth(recipe.outputItemId, recipesByOutput);
                  return `
                  <div class="list-row">
                    <div style="display:flex;align-items:center;gap:10px;min-width:0">
                      <span class="item-avatar">${icon(item?.icon || 'cog', 'icon icon-sm')}</span>
                      <div style="min-width:0">
                        <div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(item?.name || recipe.name)}</div>
                        <div class="muted" style="font-size:11.5px">${escapeHtml(recipe.station)} · Tier ${depth}</div>
                      </div>
                    </div>
                    <button type="button" class="btn btn-sm" data-open-tree="${escapeHtml(recipe.outputItemId)}">Tree</button>
                  </div>`;
                })
                .join('')}
            </div>
          </section>
        </div>
      </div>
    </div>
  `;

  container.querySelector('[data-dash-data]')?.addEventListener('click', openDataManagementModal);
  container.querySelectorAll('[data-dash-new-recipe]').forEach((btn) =>
    btn.addEventListener('click', onOpenNewRecipe),
  );
  container.querySelectorAll('[data-dash-new-project]').forEach((btn) =>
    btn.addEventListener('click', onOpenNewProject),
  );
  container.querySelectorAll('[data-open-tree]').forEach((btn) => {
    btn.addEventListener('click', () => openItemInTree(btn.getAttribute('data-open-tree'), 1));
  });
  container.querySelectorAll('[data-quick-game]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const gameId = btn.getAttribute('data-quick-game');
      const ver = btn.getAttribute('data-ver') || null;
      const modsRaw = btn.getAttribute('data-mods') || '';
      const enabledModIds = modsRaw ? modsRaw.split(',').filter(Boolean) : [];
      await selectGame(gameId, { version: ver, enabledModIds });
      showToast(`Switched to ${btn.textContent.trim()}.`, 'info');
    });
  });
  container.querySelectorAll('[data-quick-add]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-quick-add');
      const amt = Number(btn.getAttribute('data-amount') || 1);
      await adjustItemStock(id, amt, false);
      showToast(`Added +${amt} to inventory.`, 'success');
    });
  });
  container.querySelectorAll('[data-quick-fill]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-quick-fill');
      const amt = Number(btn.getAttribute('data-amount') || 0);
      await adjustItemStock(id, amt, false);
      showToast(`Filled shortage (+${amt}).`, 'success');
    });
  });
}
