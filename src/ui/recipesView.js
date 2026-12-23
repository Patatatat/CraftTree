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
    title: isEdit ? 'Edit Crafting Recipe' : 'Create Crafting Recipe',
    wide: true,
    bodyHtml: `
      <div id="recipe-form-error" class="form-error" style="display:none"></div>
      <div class="form-grid">
        <div class="field">
          <label class="field-label" for="rec-name">Recipe Name</label>
          <input id="rec-name" class="input" value="${escapeHtml(existingRecipe?.name || '')}" placeholder="e.g. Forge Steel Plate" />
        </div>
        <div class="field">
          <label class="field-label" for="rec-station">Crafting Station</label>
          <input id="rec-station" class="input" value="${escapeHtml(existingRecipe?.station || 'Workbench')}" placeholder="e.g. Smelter, Workbench" />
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
            <input id="rec-time" type="number" min="0" class="input mono" value="${existingRecipe?.craftTimeSec ?? 15}" />
          </div>
        </div>
      </div>

      <div class="field">
        <label class="field-label" for="rec-category">Category</label>
        <input id="rec-category" class="input" value="${escapeHtml(existingRecipe?.category || 'Components')}" placeholder="e.g. Refining, Alloys, Endgame" />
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
        <textarea id="rec-steps" class="textarea" placeholder="Preheat furnace crucible.&#10;Pour alloy into dual ingot molds.">${escapeHtml(initialSteps)}</textarea>
      </div>

      <div class="field">
        <label class="field-label" for="rec-notes">Notes (optional)</label>
        <input id="rec-notes" class="input" value="${escapeHtml(existingRecipe?.notes || '')}" placeholder="Batch yield tips, unlock conditions, etc." />
      </div>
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
            category: 'Material',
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
        const category = panel.querySelector('#rec-category').value.trim() || 'General';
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
            id: existingRecipe?.id || generateId('rec'),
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
          showToast(isEdit ? `Updated "${name}".` : `Created "${name}".`, 'success');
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

  const stations = ['all', ...new Set(state.recipes.map((r) => r.station).filter(Boolean))];
  const categories = ['all', ...new Set(state.recipes.map((r) => r.category).filter(Boolean))];

  const query = (state.filters.recipeSearch || '').trim().toLowerCase();
  const filtered = state.recipes.filter((recipe) => {
    const outItem = itemsById.get(recipe.outputItemId);
    const depth = getRecipeDepth(recipe.outputItemId, recipesByOutput);
    if (state.filters.recipeStation !== 'all' && recipe.station !== state.filters.recipeStation) return false;
    if (state.filters.recipeCategory !== 'all' && recipe.category !== state.filters.recipeCategory) return false;
    if (state.filters.recipeMultiStepOnly && depth < 2 && (recipe.steps?.length || 0) < 2) return false;
    if (query) {
      const hay = [
        recipe.name,
        recipe.station,
        recipe.category,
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
          <h1 class="page-title">Crafting Recipes</h1>
          <p class="page-subtitle">Define multi-step recipes, batch yields, stations, and ingredient dependencies.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" data-rec-new>
            ${icon('plus', 'icon icon-sm')}
            <span>New Recipe</span>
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
          <select id="rec-filter-category" class="select" style="width:auto;min-width:140px" aria-label="Filter by category">
            ${categories
              .map(
                (c) =>
                  `<option value="${escapeHtml(c)}" ${state.filters.recipeCategory === c ? 'selected' : ''}>${c === 'all' ? 'All Categories' : escapeHtml(c)}</option>`,
              )
              .join('')}
          </select>
          <button type="button" class="chip ${state.filters.recipeMultiStepOnly ? 'active' : ''}" data-rec-multistep>
            Multi-Step Only
          </button>
        </div>
        <span class="muted mono" style="font-size:12px">Showing ${filtered.length} of ${state.recipes.length}</span>
      </div>

      ${
        filtered.length === 0
          ? `<div class="empty-state">
              <span class="empty-icon">${icon('recipes', 'icon icon-lg')}</span>
              <h3>No matching recipes</h3>
              <p>Adjust your filters or create a new crafting recipe to expand your workshop catalog.</p>
              <button type="button" class="btn btn-primary" data-rec-new>Create Recipe</button>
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
                        <span class="badge">${escapeHtml(recipe.station)}</span>
                        <span class="badge">${escapeHtml(recipe.category)}</span>
                        <span class="badge ${check.canCraft ? 'badge-satisfied' : 'badge-missing'}">
                          ${check.canCraft ? `Ready (${check.maxCrafts}×)` : 'Missing mats'}
                        </span>
                      </div>

                      <div class="item-chip-list">
                        ${(recipe.ingredients || [])
                          .map((ing) => {
                            const ingItem = itemsById.get(ing.itemId);
                            const enough = (ingItem?.owned || 0) >= ing.qty;
                            return `<span class="item-chip mono" style="${enough ? '' : 'border-color:color-mix(in srgb,var(--status-missing) 45%,transparent)'}">
                              ${escapeHtml(ingItem?.name || ing.itemId)} <strong>×${ing.qty}</strong>
                            </span>`;
                          })
                          .join('')}
                      </div>

                      ${
                        recipe.steps?.length
                          ? `<div class="muted" style="font-size:11.5px">${recipe.steps.length} crafting step${recipe.steps.length === 1 ? '' : 's'} · ${recipe.craftTimeSec}s per batch</div>`
                          : ''
                      }

                      <div class="recipe-card-footer">
                        <div style="display:flex;gap:5px">
                          <button type="button" class="btn btn-sm" data-rec-tree="${escapeHtml(recipe.outputItemId)}" title="View visual crafting tree">
                            ${icon('tree', 'icon icon-sm')}
                            <span>Tree</span>
                          </button>
                          <button type="button" class="btn btn-sm ${check.canCraft ? 'btn-success' : ''}" data-rec-craft="${escapeHtml(recipe.id)}" ${check.canCraft ? '' : 'disabled'}>
                            ${icon('hammer', 'icon icon-sm')}
                            <span>Craft</span>
                          </button>
                        </div>
                        <div style="display:flex;gap:3px">
                          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-rec-dup="${escapeHtml(recipe.id)}" title="Duplicate recipe" aria-label="Duplicate recipe">${icon('copy', 'icon icon-sm')}</button>
                          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-rec-edit="${escapeHtml(recipe.id)}" title="Edit recipe" aria-label="Edit recipe">${icon('edit', 'icon icon-sm')}</button>
                          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-rec-del="${escapeHtml(recipe.id)}" title="Delete recipe" aria-label="Delete recipe">${icon('trash', 'icon icon-sm')}</button>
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
    btn.addEventListener('click', () => {
      if (state.items.length === 0) {
        showToast('Create at least one item in Resources first.', 'info');
        return;
      }
      openRecipeModal(null);
    }),
  );

  container.querySelector('#rec-filter-station')?.addEventListener('change', (e) => {
    updateFilters({ recipeStation: e.target.value });
  });
  container.querySelector('#rec-filter-category')?.addEventListener('change', (e) => {
    updateFilters({ recipeCategory: e.target.value });
  });
  container.querySelector('[data-rec-multistep]')?.addEventListener('click', () => {
    updateFilters({ recipeMultiStepOnly: !state.filters.recipeMultiStepOnly });
  });

  container.querySelectorAll('[data-rec-tree]').forEach((btn) => {
    btn.addEventListener('click', () => openItemInTree(btn.getAttribute('data-rec-tree'), 1));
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
      const recipe = state.recipes.find((r) => r.id === btn.getAttribute('data-rec-edit'));
      if (recipe) openRecipeModal(recipe);
    });
  });

  container.querySelectorAll('[data-rec-dup]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const recipe = state.recipes.find((r) => r.id === btn.getAttribute('data-rec-dup'));
      if (recipe) {
        openRecipeModal({ ...recipe, id: generateId('rec'), name: `${recipe.name} (Copy)` });
      }
    });
  });

  container.querySelectorAll('[data-rec-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const recipe = state.recipes.find((r) => r.id === btn.getAttribute('data-rec-del'));
      if (!recipe) return;
      confirmDialog({
        title: `Delete "${recipe.name}"?`,
        message: 'This recipe will be permanently removed from your workspace.',
        confirmLabel: 'Delete Recipe',
        danger: true,
        onConfirm: async () => {
          await removeRecipe(recipe.id);
          showToast(`Deleted "${recipe.name}".`, 'info');
        },
      });
    });
  });
}
