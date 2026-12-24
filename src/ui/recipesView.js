import { escapeHtml, generateId } from '../engine/validator.js';
import { getRecipeDepth, buildRecipesByOutputMap } from '../engine/graph.js';
import { canCraftRecipe } from '../engine/calculator.js';
import {
  getState,
  updateFilters,
  upsertItem,
  upsertRecipe,
  removeRecipe,
  executeCraft,
  openItemInTree,
} from '../state/store.js';
import { openModal, closeModal, confirmDialog } from './modal.js';
import { showToast } from './toast.js';
import { icon } from './icons.js';

function originBadge(recipe) {
  if (recipe.origin === 'mod') {
    return `<span class="badge badge-missing">${escapeHtml(recipe.modName || 'Mod')}</span>`;
  }
  if (recipe.origin === 'mod-addition') {
    return `<span class="badge badge-craftable">Added by ${escapeHtml(recipe.modName || 'Mod')}</span>`;
  }
  if (recipe.origin === 'mod-override') {
    return `<span class="badge badge-partial">Modified by ${escapeHtml(recipe.modName || 'Mod')}</span>`;
  }
  if (recipe.origin === 'custom') {
    return `<span class="badge">Custom</span>`;
  }
  return `<span class="badge">Vanilla</span>`;
}

function openRecipeDetailsModal(recipe, state) {
  const itemsById = new Map(state.items.map((i) => [i.id, i]));
  const outItem = itemsById.get(recipe.outputItemId);

  const diffHtml =
    recipe.diffSummary?.length > 0
      ? `<div class="diff-box">
          <div class="field-label" style="color:var(--status-partial)">Mod Compatibility Diff (${escapeHtml(recipe.modName || 'Mod')} vs Vanilla)</div>
          <ul style="margin:6px 0 0;padding-left:18px;font-size:12.5px">
            ${recipe.diffSummary.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
          </ul>
          ${
            recipe.vanillaRecipe
              ? `<div class="muted mono" style="font-size:11.5px;margin-top:6px">
                  Vanilla station: ${escapeHtml(recipe.vanillaRecipe.station)}
                </div>`
              : ''
          }
        </div>`
      : '';

  const versionDiffHtml =
    recipe.versionDiff?.changes?.length > 0
      ? `<div class="diff-box version">
          <div class="field-label" style="color:var(--status-craftable)">Version Difference (vs ${escapeHtml(recipe.versionDiff.comparedVersion)})</div>
          <ul style="margin:6px 0 0;padding-left:18px;font-size:12.5px">
            ${recipe.versionDiff.changes.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
          </ul>
        </div>`
      : '';

  openModal({
    title: recipe.name,
    wide: true,
    bodyHtml: `
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        ${originBadge(recipe)}
        <span class="badge">${escapeHtml(recipe.station)}</span>
        <span class="badge mono">${escapeHtml(recipe.gameVersion || state.gameContext.version)}</span>
        ${recipe.verified ? `<span class="badge badge-satisfied">${icon('check', 'icon icon-sm')} Verified ${escapeHtml(recipe.verifiedAt)}</span>` : `<span class="badge badge-partial">Unverified / Custom</span>`}
        ${recipe.progressionStage ? `<span class="badge badge-craftable">${escapeHtml(recipe.progressionStage)}</span>` : ''}
      </div>

      ${outItem?.description ? `<p class="secondary" style="font-size:13px">${escapeHtml(outItem.description)}</p>` : ''}

      <div class="field">
        <div class="field-label">Required Ingredients → Produces ${recipe.outputQty}× ${escapeHtml(outItem?.name || recipe.outputItemId)}</div>
        <div class="item-chip-list">
          ${recipe.ingredients
            .map((ing) => {
              const item = itemsById.get(ing.itemId);
              return `<button type="button" class="item-chip mono" data-det-tree="${escapeHtml(ing.itemId)}" title="Open ${escapeHtml(item?.name || ing.itemId)} in Crafting Tree">
                ${escapeHtml(item?.name || ing.itemId)} <strong>×${ing.qty}</strong>
              </button>`;
            })
            .join('')}
        </div>
      </div>

      ${diffHtml}
      ${versionDiffHtml}

      ${
        recipe.enchantingInfo || outItem?.enchantingInfo
          ? `<div class="list-row" style="flex-direction:column;align-items:flex-start;gap:4px">
              <div class="field-label">${icon('spark', 'icon icon-sm')} Enchanting / Upgrade Info</div>
              <div class="secondary" style="font-size:12.5px">${escapeHtml(recipe.enchantingInfo || outItem.enchantingInfo)}</div>
            </div>`
          : ''
      }

      ${
        recipe.notes
          ? `<p class="muted" style="font-size:12.5px"><strong>Notes:</strong> ${escapeHtml(recipe.notes)}</p>`
          : ''
      }

      <div class="list-row" style="font-size:12px">
        <div class="mono muted">ID: ${escapeHtml(recipe.itemId || recipe.outputItemId)}</div>
        ${
          recipe.sourceUrl
            ? `<a href="${escapeHtml(recipe.sourceUrl)}" target="_blank" rel="noopener noreferrer" class="source-link">Source: ${escapeHtml(recipe.modName ? `${recipe.modName} Repo` : new URL(recipe.sourceUrl).hostname)} ↗</a>`
            : `<span class="muted">User-defined recipe</span>`
        }
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn" data-det-tree="${escapeHtml(recipe.outputItemId)}">
        ${icon('tree', 'icon icon-sm')}
        <span>Open in Tree</span>
      </button>
      <button type="button" class="btn btn-primary" data-det-close>Close</button>
    `,
    onMount(panel) {
      panel.querySelector('[data-det-close]')?.addEventListener('click', closeModal);
      panel.querySelectorAll('[data-det-tree]').forEach((btn) => {
        btn.addEventListener('click', () => {
          closeModal();
          openItemInTree(btn.getAttribute('data-det-tree'), 1);
        });
      });
    },
  });
}

export function openRecipeModal(existingRecipe = null) {
  const state = getState();
  const isEdit = Boolean(existingRecipe);
  const initialIngredients = existingRecipe?.ingredients?.length
    ? existingRecipe.ingredients
    : [{ itemId: state.items[0]?.id || '', qty: 1 }];
  const initialSteps = existingRecipe?.steps?.length ? existingRecipe.steps.join('\n') : '';

  const renderItemOptions = (selectedId) =>
    state.items
      .map(
        (i) =>
          `<option value="${escapeHtml(i.id)}" ${i.id === selectedId ? 'selected' : ''}>${escapeHtml(i.name)}</option>`,
      )
      .join('');

  const buildIngredientRow = (ing = { itemId: state.items[0]?.id || '', qty: 1 }) => `
    <div class="form-row-dynamic" data-ing-row>
      <select class="select" data-ing-item>${renderItemOptions(ing.itemId)}</select>
      <input type="number" class="input mono" data-ing-qty min="1" value="${ing.qty || 1}" aria-label="Ingredient quantity" />
      <button type="button" class="btn btn-ghost btn-icon btn-sm" data-ing-remove aria-label="Remove ingredient">${icon('trash', 'icon icon-sm')}</button>
    </div>
  `;

  openModal({
    title: isEdit ? 'Edit Custom Recipe' : 'Create Custom Recipe',
    wide: true,
    bodyHtml: `
      <div id="recipe-form-error" class="form-error" style="display:none"></div>
      <div class="form-grid">
        <div class="field">
          <label class="field-label" for="rec-name">Recipe Name</label>
          <input id="rec-name" class="input" value="${escapeHtml(existingRecipe?.name || '')}" placeholder="e.g. Custom Alloy" />
        </div>
        <div class="field">
          <label class="field-label" for="rec-station">Crafting Station</label>
          <input id="rec-station" class="input" value="${escapeHtml(existingRecipe?.station || 'Workbench')}" placeholder="e.g. Crafting Table, Anvil" />
        </div>
      </div>

      <div class="form-grid">
        <div class="field">
          <label class="field-label" for="rec-output-item">Output Item</label>
          <div style="display:flex;gap:6px">
            <select id="rec-output-item" class="select">${renderItemOptions(existingRecipe?.outputItemId)}</select>
            <button type="button" class="btn btn-sm" data-quick-create-item title="Create a brand-new item">+ New</button>
          </div>
        </div>
        <div class="form-grid" style="gap:8px">
          <div class="field">
            <label class="field-label" for="rec-output-qty">Output Qty</label>
            <input id="rec-output-qty" type="number" min="1" class="input mono" value="${existingRecipe?.outputQty || 1}" />
          </div>
          <div class="field">
            <label class="field-label" for="rec-time">Craft Time (s)</label>
            <input id="rec-time" type="number" min="0" class="input mono" value="${existingRecipe?.craftTimeSec ?? 0}" />
          </div>
        </div>
      </div>

      <div class="field">
        <label class="field-label" for="rec-category">Category</label>
        <input id="rec-category" class="input" value="${escapeHtml(existingRecipe?.category || 'Custom')}" placeholder="e.g. Weapons, Redstone, Consumables" />
      </div>

      <div class="field">
        <div style="display:flex;align-items:center;justify-content:space-between">
          <label class="field-label">Required Ingredients</label>
          <button type="button" class="btn btn-sm" data-add-ing>${icon('plus', 'icon icon-sm')} Add Ingredient</button>
        </div>
        <div id="rec-ing-list" class="list-stack" style="gap:8px">
          ${initialIngredients.map((ing) => buildIngredientRow(ing)).join('')}
        </div>
      </div>

      <div class="field">
        <label class="field-label" for="rec-steps">Crafting Steps (one step per line)</label>
        <textarea id="rec-steps" class="textarea" placeholder="Optional crafting instructions…">${escapeHtml(initialSteps)}</textarea>
      </div>

      <div class="field">
        <label class="field-label" for="rec-notes">Notes (optional)</label>
        <input id="rec-notes" class="input" value="${escapeHtml(existingRecipe?.notes || '')}" placeholder="Source, unlock stage, or custom rule." />
      </div>
      <p class="muted" style="font-size:11.5px">User-created recipes are labeled <strong>Custom / Unverified</strong> so official game recipes stay clearly distinguishable.</p>
    `,
    footerHtml: `
      <button type="button" class="btn" data-rec-cancel>Cancel</button>
      <button type="button" class="btn btn-primary" data-rec-save>${isEdit ? 'Save Changes' : 'Create Recipe'}</button>
    `,
    onMount(panel) {
      const errBox = panel.querySelector('#recipe-form-error');
      const ingList = panel.querySelector('#rec-ing-list');
      const showError = (msg) => {
        errBox.textContent = msg;
        errBox.style.display = 'block';
      };

      const bindRemoveButtons = () => {
        ingList.querySelectorAll('[data-ing-remove]').forEach((btn) => {
          btn.onclick = () => {
            if (ingList.querySelectorAll('[data-ing-row]').length <= 1) return;
            btn.closest('[data-ing-row]')?.remove();
          };
        });
      };
      bindRemoveButtons();

      panel.querySelector('[data-add-ing]')?.addEventListener('click', () => {
        const currentItems = getState().items;
        const wrap = document.createElement('div');
        wrap.innerHTML = buildIngredientRow({ itemId: currentItems[0]?.id || '', qty: 1 });
        const row = wrap.firstElementChild;
        row.querySelector('[data-ing-item]').innerHTML = currentItems
          .map((i) => `<option value="${escapeHtml(i.id)}">${escapeHtml(i.name)}</option>`)
          .join('');
        ingList.appendChild(row);
        bindRemoveButtons();
      });

      panel.querySelector('[data-quick-create-item]')?.addEventListener('click', async () => {
        const name = globalThis.prompt('New item / resource name:');
        if (!name || !name.trim()) return;
        try {
          const item = await upsertItem({
            id: generateId('item'),
            name: name.trim(),
            category: 'Custom',
            owned: 0,
          });
          const optHtml = `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)}</option>`;
          panel.querySelectorAll('#rec-output-item, [data-ing-item]').forEach((sel) => {
            sel.insertAdjacentHTML('beforeend', optHtml);
          });
          panel.querySelector('#rec-output-item').value = item.id;
          showToast(`Created "${item.name}".`, 'success');
        } catch (err) {
          showError(err.message);
        }
      });

      panel.querySelector('[data-rec-cancel]')?.addEventListener('click', closeModal);

      panel.querySelector('[data-rec-save]')?.addEventListener('click', async () => {
        errBox.style.display = 'none';
        const outputItemId = panel.querySelector('#rec-output-item').value;
        const outputItemName = getState().items.find((i) => i.id === outputItemId)?.name || 'Item';
        const name = panel.querySelector('#rec-name').value.trim() || `Craft ${outputItemName}`;
        const station = panel.querySelector('#rec-station').value.trim() || 'Workbench';
        const outputQty = Number(panel.querySelector('#rec-output-qty').value || 1);
        const craftTimeSec = Number(panel.querySelector('#rec-time').value || 0);
        const category = panel.querySelector('#rec-category').value.trim() || 'Custom';
        const notes = panel.querySelector('#rec-notes').value.trim();
        const steps = panel
          .querySelector('#rec-steps')
          .value.split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean);

        const ingredients = Array.from(ingList.querySelectorAll('[data-ing-row]')).map((row) => ({
          itemId: row.querySelector('[data-ing-item]').value,
          qty: Number(row.querySelector('[data-ing-qty]').value || 1),
        }));

        try {
          await upsertRecipe({
            id: existingRecipe?.origin === 'custom' ? existingRecipe.id : generateId('rec'),
            name,
            outputItemId,
            outputQty,
            station,
            craftTimeSec,
            category,
            ingredients,
            steps,
            notes,
          });
          closeModal();
          showToast(isEdit ? `Saved "${name}".` : `Created "${name}".`, 'success');
        } catch (err) {
          showError(err.message);
        }
      });
    },
  });
}

export function renderRecipesView(container, state) {
  const recipesByOutput = buildRecipesByOutputMap(state.recipes);
  const itemsById = new Map(state.items.map((i) => [i.id, i]));
  const ctx = state.gameContext;

  const stations = ['all', ...new Set(state.recipes.map((r) => r.station).filter(Boolean))];
  const categories = ['all', ...new Set(state.recipes.map((r) => r.category).filter(Boolean))];
  const hasMods = state.recipes.some((r) => r.origin === 'mod' || r.origin === 'mod-addition' || r.origin === 'mod-override');
  const originFilter = state.filters.recipeOrigin || 'all';

  const query = (state.filters.recipeSearch || '').trim().toLowerCase();
  const filtered = state.recipes.filter((recipe) => {
    const outItem = itemsById.get(recipe.outputItemId);
    const depth = getRecipeDepth(recipe.outputItemId, recipesByOutput);
    if (state.filters.recipeStation !== 'all' && recipe.station !== state.filters.recipeStation) return false;
    if (state.filters.recipeCategory !== 'all' && recipe.category !== state.filters.recipeCategory) return false;
    if (originFilter !== 'all') {
      if (originFilter === 'vanilla' && recipe.origin !== 'vanilla') return false;
      if (originFilter === 'mod' && recipe.origin !== 'mod' && recipe.origin !== 'mod-addition') return false;
      if (originFilter === 'override' && recipe.origin !== 'mod-override') return false;
      if (originFilter === 'custom' && recipe.origin !== 'custom') return false;
    }
    if (state.filters.recipeMultiStepOnly && depth < 2) return false;
    if (query) {
      const hay = [
        recipe.name,
        recipe.station,
        recipe.category,
        recipe.progressionStage,
        recipe.modName,
        outItem?.name,
        ...(recipe.ingredients || []).map((i) => itemsById.get(i.itemId)?.name),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  container.innerHTML = `
    <div class="view-enter">
      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHtml(ctx.shortName)} Recipes</h1>
          <p class="page-subtitle">
            Version <span class="mono">${escapeHtml(ctx.version)}</span>
            ${ctx.activeMods?.length ? ` · + ${escapeHtml(ctx.activeMods.map((m) => m.name).join(', '))}` : ''}
            · Click any ingredient chip to jump straight to its crafting tree.
          </p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" data-rec-new>
            ${icon('plus', 'icon icon-sm')}
            <span>New Custom Recipe</span>
          </button>
        </div>
      </div>

      <div class="toolbar">
        <div class="toolbar-group">
          <select id="rec-filter-station" class="select" style="width:auto;min-width:140px" aria-label="Filter by station">
            ${stations
              .map(
                (s) =>
                  `<option value="${escapeHtml(s)}" ${state.filters.recipeStation === s ? 'selected' : ''}>${s === 'all' ? 'All Stations' : escapeHtml(s)}</option>`,
              )
              .join('')}
          </select>
          <select id="rec-filter-category" class="select" style="width:auto;min-width:130px" aria-label="Filter by category">
            ${categories
              .map(
                (c) =>
                  `<option value="${escapeHtml(c)}" ${state.filters.recipeCategory === c ? 'selected' : ''}>${c === 'all' ? 'All Categories' : escapeHtml(c)}</option>`,
              )
              .join('')}
          </select>
          ${
            hasMods
              ? `
                <button type="button" class="chip ${originFilter === 'all' ? 'active' : ''}" data-rec-origin="all">All Origins</button>
                <button type="button" class="chip ${originFilter === 'vanilla' ? 'active' : ''}" data-rec-origin="vanilla">Vanilla</button>
                <button type="button" class="chip ${originFilter === 'mod' ? 'active' : ''}" data-rec-origin="mod">Mod Added</button>
                <button type="button" class="chip ${originFilter === 'override' ? 'active' : ''}" data-rec-origin="override">Mod Diffs</button>
              `
              : ''
          }
          <button type="button" class="chip ${state.filters.recipeMultiStepOnly ? 'active' : ''}" data-rec-multistep>
            Multi-Step
          </button>
        </div>
        <span class="muted mono" style="font-size:12px">Showing ${filtered.length} of ${state.recipes.length}</span>
      </div>

      ${
        filtered.length === 0
          ? `<div class="empty-state">
              <span class="empty-icon">${icon('recipes', 'icon icon-lg')}</span>
              <h3>No matching recipes</h3>
              <p>Adjust your filters or switch games to browse another database.</p>
              <a href="#/games" class="btn btn-primary">Browse Games</a>
            </div>`
          : `<div class="cards-grid">
              ${filtered
                .map((recipe) => {
                  const outItem = itemsById.get(recipe.outputItemId);
                  const depth = getRecipeDepth(recipe.outputItemId, recipesByOutput);
                  const check = canCraftRecipe(recipe, 1, state.items);
                  return `
                    <article class="card card-interactive recipe-card">
                      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px">
                        <div style="display:flex;align-items:center;gap:10px;min-width:0">
                          <span class="item-avatar">${icon(outItem?.icon || 'cog', 'icon')}</span>
                          <div style="min-width:0">
                            <h3 style="font-size:15.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(recipe.name)}</h3>
                            <div class="muted" style="font-size:12px">
                              Produces <strong class="mono">${recipe.outputQty}× ${escapeHtml(outItem?.name || recipe.outputItemId)}</strong>
                            </div>
                          </div>
                        </div>
                        <span class="badge badge-tier">T${depth}</span>
                      </div>

                      <div class="recipe-meta-row">
                        ${originBadge(recipe)}
                        <span class="badge">${escapeHtml(recipe.station)}</span>
                        ${recipe.progressionStage ? `<span class="badge badge-craftable">${escapeHtml(recipe.progressionStage)}</span>` : ''}
                        <span class="badge ${check.canCraft ? 'badge-satisfied' : 'badge-missing'}">
                          ${check.canCraft ? `Ready (${check.maxCrafts}×)` : 'Need mats'}
                        </span>
                      </div>

                      <div class="item-chip-list">
                        ${(recipe.ingredients || [])
                          .map((ing) => {
                            const ingItem = itemsById.get(ing.itemId);
                            const enough = (ingItem?.owned || 0) >= ing.qty;
                            return `<button type="button" class="item-chip mono" data-rec-tree="${escapeHtml(ing.itemId)}" style="${enough ? '' : 'border-color:color-mix(in srgb,var(--status-missing) 45%,transparent)'}" title="Inspect ${escapeHtml(ingItem?.name || ing.itemId)}">
                              ${escapeHtml(ingItem?.name || ing.itemId)} <strong>×${ing.qty}</strong>
                            </button>`;
                          })
                          .join('')}
                      </div>

                      ${
                        recipe.diffSummary?.length
                          ? `<div class="inline-diff-note">${escapeHtml(recipe.diffSummary[0])}${recipe.diffSummary.length > 1 ? ` (+${recipe.diffSummary.length - 1} more)` : ''}</div>`
                          : recipe.versionDiff?.changes?.length
                            ? `<div class="inline-diff-note version">Diff vs ${escapeHtml(recipe.versionDiff.comparedVersion)}: ${escapeHtml(recipe.versionDiff.changes[0])}</div>`
                            : ''
                      }

                      <div class="recipe-card-footer">
                        <div style="display:flex;gap:5px">
                          <button type="button" class="btn btn-sm" data-rec-tree="${escapeHtml(recipe.outputItemId)}">
                            ${icon('tree', 'icon icon-sm')}
                            <span>Tree</span>
                          </button>
                          <button type="button" class="btn btn-sm" data-rec-info="${escapeHtml(recipe.id)}">
                            Details
                          </button>
                          <button type="button" class="btn btn-sm ${check.canCraft ? 'btn-success' : ''}" data-rec-craft="${escapeHtml(recipe.id)}" ${check.canCraft ? '' : 'disabled'}>
                            ${icon('hammer', 'icon icon-sm')}
                          </button>
                        </div>
                        <div style="display:flex;gap:2px">
                          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-rec-edit="${escapeHtml(recipe.id)}" title="Edit / override recipe" aria-label="Edit recipe">${icon('edit', 'icon icon-sm')}</button>
                          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-rec-del="${escapeHtml(recipe.id)}" title="Hide or delete recipe" aria-label="Delete recipe">${icon('trash', 'icon icon-sm')}</button>
                        </div>
                      </div>
                    </article>
                  `;
                })
                .join('')}
            </div>`
      }
    </div>
  `;

  container.querySelectorAll('[data-rec-new]').forEach((btn) =>
    btn.addEventListener('click', () => openRecipeModal(null)),
  );
  container.querySelector('#rec-filter-station')?.addEventListener('change', (e) => {
    updateFilters({ recipeStation: e.target.value });
  });
  container.querySelector('#rec-filter-category')?.addEventListener('change', (e) => {
    updateFilters({ recipeCategory: e.target.value });
  });
  container.querySelectorAll('[data-rec-origin]').forEach((btn) => {
    btn.addEventListener('click', () => updateFilters({ recipeOrigin: btn.getAttribute('data-rec-origin') }));
  });
  container.querySelector('[data-rec-multistep]')?.addEventListener('click', () => {
    updateFilters({ recipeMultiStepOnly: !state.filters.recipeMultiStepOnly });
  });
  container.querySelectorAll('[data-rec-tree]').forEach((btn) => {
    btn.addEventListener('click', () => openItemInTree(btn.getAttribute('data-rec-tree'), 1));
  });
  container.querySelectorAll('[data-rec-info]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rec = state.recipes.find((r) => r.id === btn.getAttribute('data-rec-info'));
      if (rec) openRecipeDetailsModal(rec, state);
    });
  });
  container.querySelectorAll('[data-rec-craft]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await executeCraft(btn.getAttribute('data-rec-craft'), 1);
        showToast(`Crafted ${res.produced}× via ${res.recipe.name}.`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
  container.querySelectorAll('[data-rec-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rec = state.recipes.find((r) => r.id === btn.getAttribute('data-rec-edit'));
      if (rec) openRecipeModal(rec);
    });
  });
  container.querySelectorAll('[data-rec-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rec = state.recipes.find((r) => r.id === btn.getAttribute('data-rec-del'));
      if (!rec) return;
      confirmDialog({
        title: `Remove "${rec.name}"?`,
        message: rec.origin === 'custom'
          ? 'This custom recipe will be permanently deleted.'
          : 'This official recipe will be hidden from your current game context (you can restore it via Export / Reset).',
        confirmLabel: 'Remove',
        danger: true,
        onConfirm: async () => {
          await removeRecipe(rec.id);
          showToast(`Removed "${rec.name}".`, 'info');
        },
      });
    });
  });
}
