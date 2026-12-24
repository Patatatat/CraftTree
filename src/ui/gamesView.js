import { escapeHtml } from '../engine/validator.js';
import { listGames, getModMeta } from '../databases/registry.js';
import { selectGame, openItemInTree } from '../state/store.js';
import { showToast } from './toast.js';
import { icon } from './icons.js';

export function renderGamesView(container, state) {
  const games = listGames();
  const calamity = getModMeta('calamity');
  const activeId = state.gameContext.gameId;
  const activeMods = new Set(state.gameContext.enabledModIds || []);

  container.innerHTML = `
    <div class="view-enter">
      <div class="page-header">
        <div>
          <h1 class="page-title">Game Databases &amp; Mods</h1>
          <p class="page-subtitle">Switch between verified crafting databases, select game versions, and toggle compatible mods without losing your per-game inventory or projects.</p>
        </div>
      </div>

      <div class="games-grid">
        ${games
          .map((game) => {
            const isCurrent = activeId === game.id;
            const currentVer = isCurrent ? state.gameContext.version : game.defaultVersion;
            const hasCalamity = game.mods?.some((m) => m.id === 'calamity');
            const isCalamityActive = isCurrent && activeMods.has('calamity');
            return `
              <article class="card game-card ${isCurrent ? 'active-game' : ''}" style="--game-accent:${escapeHtml(game.accentColor)}">
                <div class="game-card-head">
                  <div style="display:flex;align-items:center;gap:12px;min-width:0">
                    <span class="game-icon-badge" style="color:${escapeHtml(game.accentColor)};border-color:${escapeHtml(game.accentColor)}44;background:${escapeHtml(game.accentColor)}1a">
                      ${icon(game.icon, 'icon icon-lg')}
                    </span>
                    <div style="min-width:0">
                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                        <h2 style="font-size:19px">${escapeHtml(game.name)}</h2>
                        ${isCurrent && !isCalamityActive ? `<span class="badge badge-satisfied">Active</span>` : ''}
                      </div>
                      <p class="muted" style="font-size:12.5px">${escapeHtml(game.tagline)}</p>
                    </div>
                  </div>
                </div>

                <p class="secondary" style="font-size:13px">${escapeHtml(game.description)}</p>

                <div class="game-stats-row">
                  <span class="badge mono">${game.itemCount} items</span>
                  <span class="badge mono">${game.recipeCount} verified recipes</span>
                  <span class="badge badge-satisfied">${icon('check', 'icon icon-sm')} ${escapeHtml(game.verifiedAt)}</span>
                </div>

                <div class="game-controls-box">
                  <div class="field" style="flex:1;min-width:160px">
                    <label class="field-label" for="ver-select-${escapeHtml(game.id)}">Game Version</label>
                    <select id="ver-select-${escapeHtml(game.id)}" class="select" data-game-ver="${escapeHtml(game.id)}">
                      ${game.versions
                        .map(
                          (v) =>
                            `<option value="${escapeHtml(v.id)}" ${v.id === currentVer ? 'selected' : ''}>${escapeHtml(v.label)}</option>`,
                        )
                        .join('')}
                    </select>
                  </div>
                </div>

                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:auto">
                  <button type="button" class="btn btn-primary" data-select-game="${escapeHtml(game.id)}" data-with-mods="">
                    ${isCurrent && !isCalamityActive ? 'Open Dashboard' : `Load ${escapeHtml(game.shortName)}`}
                  </button>
                  <button type="button" class="btn" data-preview-tree="${escapeHtml(game.id)}" data-item="${escapeHtml(game.featuredItemId)}" data-with-mods="">
                    ${icon('tree', 'icon icon-sm')}
                    <span>Inspect Tree</span>
                  </button>
                  ${
                    hasCalamity && calamity
                      ? `<button type="button" class="btn btn-sm" data-select-game="${escapeHtml(game.id)}" data-with-mods="calamity" style="border-color:${escapeHtml(calamity.accentColor)}66;color:${escapeHtml(calamity.accentColor)}">
                          + With Calamity v${escapeHtml(calamity.version)}
                        </button>`
                      : ''
                  }
                </div>

                <div class="game-source-line">
                  <span class="muted">Source:</span>
                  <a href="${escapeHtml(game.sourceHomeUrl)}" target="_blank" rel="noopener noreferrer" class="source-link">
                    ${escapeHtml(game.sourceLabel)} ↗
                  </a>
                </div>
              </article>
            `;
          })
          .join('')}

        ${
          calamity
            ? `
              <article class="card game-card ${activeId === 'terraria' && activeMods.has('calamity') ? 'active-game' : ''}" style="--game-accent:${escapeHtml(calamity.accentColor)}">
                <div class="game-card-head">
                  <div style="display:flex;align-items:center;gap:12px;min-width:0">
                    <span class="game-icon-badge" style="color:${escapeHtml(calamity.accentColor)};border-color:${escapeHtml(calamity.accentColor)}44;background:${escapeHtml(calamity.accentColor)}1a">
                      ${icon('flame', 'icon icon-lg')}
                    </span>
                    <div style="min-width:0">
                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                        <h2 style="font-size:19px">Terraria: ${escapeHtml(calamity.name)}</h2>
                        <span class="badge" style="color:${escapeHtml(calamity.accentColor)};border-color:${escapeHtml(calamity.accentColor)}55">MOD v${escapeHtml(calamity.version)}</span>
                        ${activeId === 'terraria' && activeMods.has('calamity') ? `<span class="badge badge-satisfied">Active</span>` : ''}
                      </div>
                      <p class="muted" style="font-size:12.5px">${escapeHtml(calamity.tagline)}</p>
                    </div>
                  </div>
                </div>

                <p class="secondary" style="font-size:13px">${escapeHtml(calamity.description)}</p>

                <div class="game-stats-row">
                  <span class="badge mono">+${calamity.itemCount} mod items</span>
                  <span class="badge mono">+${calamity.recipeCount} mod recipes</span>
                  <span class="badge mono">+${calamity.additionCount} QoL additions</span>
                  <span class="badge badge-partial mono">${calamity.overrideCount} vanilla overrides</span>
                </div>

                <div class="list-row" style="font-size:12px">
                  <span class="secondary">Requires: <strong>Terraria 1.4.4.9</strong> · Modded recipes &amp; vanilla diffs clearly labeled.</span>
                </div>

                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:auto">
                  <button type="button" class="btn btn-primary" data-select-game="terraria" data-with-mods="calamity" data-force-version="1.4.4.9">
                    ${activeId === 'terraria' && activeMods.has('calamity') ? 'Open Calamity' : 'Enable Calamity Mod'}
                  </button>
                  <button type="button" class="btn" data-preview-tree="terraria" data-item="${escapeHtml(calamity.featuredItemId)}" data-with-mods="calamity" data-force-version="1.4.4.9">
                    ${icon('tree', 'icon icon-sm')}
                    <span>Inspect Exoblade Tree</span>
                  </button>
                </div>

                <div class="game-source-line">
                  <span class="muted">Source:</span>
                  <a href="${escapeHtml(calamity.sourceHomeUrl)}" target="_blank" rel="noopener noreferrer" class="source-link">
                    ${escapeHtml(calamity.sourceLabel)} ↗
                  </a>
                </div>
              </article>
            `
            : ''
        }
      </div>

      <section class="card" style="margin-top:20px">
        <div class="card-header">
          <h2 class="card-title">${icon('check', 'icon icon-sm')} Data Accuracy, Sources &amp; Attribution</h2>
        </div>
        <p class="secondary" style="font-size:13px;line-height:1.6">
          Every official recipe shipped with CraftTree includes its game name, mod origin (when applicable), version,
          crafting station, source reference URL, and verification date. No copyrighted game sprites or textures are redistributed;
          CraftTree uses original vector icons. Calamity Mod v2.2.2 recipes are cross-checked directly against the public
          <a href="https://github.com/CalamityTeam/CalamityModPublic" target="_blank" rel="noopener noreferrer" class="source-link">CalamityModPublic</a>
          source mirror, and vanilla databases cite official community wikis (<a href="https://minecraft.wiki/" target="_blank" rel="noopener noreferrer" class="source-link">minecraft.wiki</a>,
          <a href="https://terraria.wiki.gg/" target="_blank" rel="noopener noreferrer" class="source-link">terraria.wiki.gg</a>,
          <a href="https://theforest.fandom.com/wiki/Crafting" target="_blank" rel="noopener noreferrer" class="source-link">The Forest Wiki</a>, and
          <a href="https://sonsoftheforest.wiki.gg/" target="_blank" rel="noopener noreferrer" class="source-link">sonsoftheforest.wiki.gg</a>).
        </p>
      </section>
    </div>
  `;

  container.querySelectorAll('[data-select-game]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const gameId = btn.getAttribute('data-select-game');
      const forceVer = btn.getAttribute('data-force-version');
      const verSelect = container.querySelector(`#ver-select-${gameId}`);
      const version = forceVer || verSelect?.value || null;
      const modsRaw = btn.getAttribute('data-with-mods') || '';
      const enabledModIds = modsRaw ? modsRaw.split(',').filter(Boolean) : [];
      await selectGame(gameId, { version, enabledModIds });
      const label = enabledModIds.includes('calamity') ? 'Terraria + Calamity Mod' : gameId;
      showToast(`Loaded ${label} (${state.gameContext.version}).`, 'success');
      globalThis.location.hash = '#/dashboard';
    });
  });

  container.querySelectorAll('[data-preview-tree]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const gameId = btn.getAttribute('data-preview-tree');
      const itemId = btn.getAttribute('data-item');
      const forceVer = btn.getAttribute('data-force-version');
      const verSelect = container.querySelector(`#ver-select-${gameId}`);
      const version = forceVer || verSelect?.value || null;
      const modsRaw = btn.getAttribute('data-with-mods') || '';
      const enabledModIds = modsRaw ? modsRaw.split(',').filter(Boolean) : [];
      await selectGame(gameId, { version, enabledModIds });
      openItemInTree(itemId, 1);
    });
  });
}
