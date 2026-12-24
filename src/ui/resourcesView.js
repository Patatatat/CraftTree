import { escapeHtml, generateId, clampQty } from '../engine/validator.js';
import { calculateGlobalDeficits } from '../engine/calculator.js';
import {
  updateFilters,
  upsertItem,
  adjustItemStock,
  removeItem,
  openItemInTree,
} from '../state/store.js';
import { openModal, closeModal, confirmDialog } from './modal.js';
import { showToast } from './toast.js';
import { icon, ITEM_ICON_OPTIONS } from './icons.js';

export function openItemModal(existingItem = null) {
  const isEdit = Boolean(existingItem);
  openModal({
    title: isEdit ? 'Edit Resource / Item' : 'Add Resource / Item',
    bodyHtml: `
      <div id="item-form-error" class="form-error" style="display:none"></div>
      <div class="form-grid">
        <div class="field">
          <label class="field-label" for="item-name">Name</label>
          <input id="item-name" class="input" value="${escapeHtml(existingItem?.name || '')}" placeholder="e.g. Titanium Ore" />
        </div>
        <div class="field">
          <label class="field-label" for="item-category">Category</label>
          <input id="item-category" class="input" value="${escapeHtml(existingItem?.category || 'Raw Ore')}" placeholder="e.g. Raw Ore, Component" />
        </div>
      </div>

      <div class="form-grid">
        <div class="field">
          <label class="field-label" for="item-owned">Owned Quantity</label>
          <input id="item-owned" type="number" min="0" class="input mono" value="${existingItem?.owned ?? 0}" />
        </div>
        <div class="field">
          <label class="field-label" for="item-unit">Unit</label>
          <input id="item-unit" class="input" value="${escapeHtml(existingItem?.unit || 'pcs')}" placeholder="pcs, bars, vials" />
        </div>
      </div>

      <div class="form-grid">
        <div class="field">
          <label class="field-label" for="item-rarity">Rarity</label>
          <select id="item-rarity" class="select">
            ${['common', 'uncommon', 'rare', 'epic', 'legendary']
              .map(
                (r) =>
                  `<option value="${r}" ${(existingItem?.rarity || 'common') === r ? 'selected' : ''}>${r[0].toUpperCase() + r.slice(1)}</option>`,
              )
              .join('')}
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="item-icon">Icon</label>
          <select id="item-icon" class="select">
            ${ITEM_ICON_OPTIONS.map(
              (name) =>
                `<option value="${name}" ${(existingItem?.icon || 'gem') === name ? 'selected' : ''}>${name[0].toUpperCase() + name.slice(1)}</option>`,
            ).join('')}
          </select>
        </div>
      </div>

      <div class="field">
        <label class="field-label" for="item-desc">Description (optional)</label>
        <textarea id="item-desc" class="textarea" placeholder="Where to gather or how this resource is used.">${escapeHtml(existingItem?.description || '')}</textarea>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn" data-item-cancel>Cancel</button>
      <button type="button" class="btn btn-primary" data-item-save>${isEdit ? 'Save Changes' : 'Add Resource'}</button>
    `,
    onMount(panel) {
      const errBox = panel.querySelector('#item-form-error');
      panel.querySelector('[data-item-cancel]')?.addEventListener('click', closeModal);
      panel.querySelector('[data-item-save]')?.addEventListener('click', async () => {
        try {
          await upsertItem({
            id: existingItem?.id || generateId('item'),
            name: panel.querySelector('#item-name').value,
            category: panel.querySelector('#item-category').value,
            owned: Number(panel.querySelector('#item-owned').value || 0),
            unit: panel.querySelector('#item-unit').value,
            rarity: panel.querySelector('#item-rarity').value,
            icon: panel.querySelector('#item-icon').value,
            description: panel.querySelector('#item-desc').value,
          });
          closeModal();
          showToast(isEdit ? 'Resource updated.' : 'Resource added.', 'success');
        } catch (err) {
          errBox.textContent = err.message;
          errBox.style.display = 'block';
        }
      });
    },
  });
}

export function renderResourcesView(container, state) {
  const craftableIds = new Set(state.recipes.map((r) => r.outputItemId));
  const deficits = calculateGlobalDeficits(state.projects, state.items, state.recipes);
  const query = (state.filters.resourceSearch || '').trim().toLowerCase();
  const mode = state.filters.resourceFilter || 'all';

  const filtered = state.items
    .filter((item) => {
      const isCraftable = craftableIds.has(item.id);
      const demand = deficits.byItemId.get(item.id);
      if (mode === 'raw' && isCraftable) return false;
      if (mode === 'craftable' && !isCraftable) return false;
      if (mode === 'deficit' && !(demand && demand.deficit > 0)) return false;
      if (mode === 'instock' && (item.owned || 0) <= 0) return false;
      if (query) {
        const hay = `${item.name} ${item.category} ${item.description || ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const da = deficits.byItemId.get(a.id)?.deficit || 0;
      const db = deficits.byItemId.get(b.id)?.deficit || 0;
      if (db !== da) return db - da;
      return a.name.localeCompare(b.name);
    });

  const filters = [
    { id: 'all', label: 'All' },
    { id: 'deficit', label: `Deficits (${deficits.deficits.length})` },
    { id: 'raw', label: 'Raw Materials' },
    { id: 'craftable', label: 'Craftable' },
    { id: 'instock', label: 'In Stock' },
  ];

  container.innerHTML = `
    <div class="view-enter">
      <div class="page-header">
        <div>
          <h1 class="page-title">Resources &amp; Inventory</h1>
          <p class="page-subtitle">Update owned quantities and monitor total shortages across all active crafting projects.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" data-res-new>
            ${icon('plus', 'icon icon-sm')}
            <span>Add Resource</span>
          </button>
        </div>
      </div>

      <div class="toolbar">
        <div class="toolbar-group">
          ${filters
            .map(
              (f) => `<button type="button" class="chip ${mode === f.id ? 'active' : ''}" data-res-filter="${f.id}">${escapeHtml(f.label)}</button>`,
            )
            .join('')}
        </div>
        <span class="muted mono" style="font-size:12px">${filtered.length} of ${state.items.length} items</span>
      </div>

      ${
        filtered.length === 0
          ? `<div class="empty-state">
              <span class="empty-icon">${icon('resources', 'icon icon-lg')}</span>
              <h3>No matching resources</h3>
              <p>Try a different filter or add a new resource to your inventory.</p>
              <button type="button" class="btn btn-primary" data-res-new>Add Resource</button>
            </div>`
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Resource</th>
                    <th>Type</th>
                    <th>Owned Stock</th>
                    <th>Project Need</th>
                    <th>Deficit</th>
                    <th style="text-align:right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered
                    .map((item) => {
                      const isCraftable = craftableIds.has(item.id);
                      const demand = deficits.byItemId.get(item.id);
                      const needed = demand?.totalNeeded || 0;
                      const short = demand?.deficit || 0;
                      return `
                        <tr>
                          <td>
                            <div style="display:flex;align-items:center;gap:10px">
                              <span class="item-avatar">${icon(item.icon, 'icon icon-sm')}</span>
                              <div>
                                <div style="font-weight:600;display:flex;align-items:center;gap:6px;flex-wrap:wrap" class="rarity-${escapeHtml(item.rarity)}">
                                  ${escapeHtml(item.name)}
                                  ${item.origin === 'mod' ? `<span class="badge badge-missing" style="font-size:10px;padding:0 6px">${escapeHtml(item.modName || 'Mod')}</span>` : ''}
                                  ${item.origin === 'custom' ? `<span class="badge" style="font-size:10px;padding:0 6px">Custom</span>` : ''}
                                </div>
                                <div class="muted" style="font-size:11.5px">${escapeHtml(item.category)}</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span class="badge ${isCraftable ? 'badge-craftable' : ''}">${isCraftable ? 'Craftable' : 'Raw'}</span>
                          </td>
                          <td>
                            <div class="stock-stepper">
                              <button type="button" class="btn btn-sm btn-icon" data-stock-delta="${escapeHtml(item.id)}" data-delta="-1" aria-label="Subtract 1 ${escapeHtml(item.name)}">−</button>
                              <input type="number" min="0" class="input stock-input" data-stock-input="${escapeHtml(item.id)}" value="${item.owned}" aria-label="Owned quantity for ${escapeHtml(item.name)}" />
                              <button type="button" class="btn btn-sm btn-icon" data-stock-delta="${escapeHtml(item.id)}" data-delta="1" aria-label="Add 1 ${escapeHtml(item.name)}">+</button>
                              <button type="button" class="btn btn-sm" data-stock-delta="${escapeHtml(item.id)}" data-delta="10">+10</button>
                            </div>
                          </td>
                          <td class="mono">${needed > 0 ? needed : '—'}</td>
                          <td>
                            ${
                              short > 0
                                ? `<div style="display:flex;align-items:center;gap:6px">
                                    <span class="badge badge-missing mono">−${short}</span>
                                    <button type="button" class="btn btn-success btn-sm" data-stock-delta="${escapeHtml(item.id)}" data-delta="${short}">Fill</button>
                                  </div>`
                                : needed > 0
                                  ? `<span class="badge badge-satisfied">${icon('check', 'icon icon-sm')} OK</span>`
                                  : `<span class="muted">—</span>`
                            }
                          </td>
                          <td style="text-align:right">
                            <div style="display:inline-flex;gap:4px">
                              <button type="button" class="btn btn-ghost btn-icon btn-sm" data-res-tree="${escapeHtml(item.id)}" title="Open in Crafting Tree" aria-label="Open ${escapeHtml(item.name)} in tree">${icon('tree', 'icon icon-sm')}</button>
                              <button type="button" class="btn btn-ghost btn-icon btn-sm" data-res-edit="${escapeHtml(item.id)}" title="Edit resource" aria-label="Edit ${escapeHtml(item.name)}">${icon('edit', 'icon icon-sm')}</button>
                              <button type="button" class="btn btn-ghost btn-icon btn-sm" data-res-del="${escapeHtml(item.id)}" title="Delete resource" aria-label="Delete ${escapeHtml(item.name)}">${icon('trash', 'icon icon-sm')}</button>
                            </div>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>`
      }
    </div>
  `;

  container.querySelectorAll('[data-res-new]').forEach((btn) =>
    btn.addEventListener('click', () => openItemModal(null)),
  );
  container.querySelectorAll('[data-res-filter]').forEach((btn) => {
    btn.addEventListener('click', () => updateFilters({ resourceFilter: btn.getAttribute('data-res-filter') }));
  });
  container.querySelectorAll('[data-stock-delta]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-stock-delta');
      const delta = Number(btn.getAttribute('data-delta') || 0);
      await adjustItemStock(id, delta, false);
    });
  });
  container.querySelectorAll('[data-stock-input]').forEach((input) => {
    input.addEventListener('change', async () => {
      const id = input.getAttribute('data-stock-input');
      await adjustItemStock(id, clampQty(input.value, 0), true);
      showToast('Inventory updated.', 'success');
    });
  });
  container.querySelectorAll('[data-res-tree]').forEach((btn) => {
    btn.addEventListener('click', () => openItemInTree(btn.getAttribute('data-res-tree'), 1));
  });
  container.querySelectorAll('[data-res-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = state.items.find((i) => i.id === btn.getAttribute('data-res-edit'));
      if (item) openItemModal(item);
    });
  });
  container.querySelectorAll('[data-res-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = state.items.find((i) => i.id === btn.getAttribute('data-res-del'));
      if (!item) return;
      confirmDialog({
        title: `Delete "${item.name}"?`,
        message: 'This resource will be removed from your inventory if unused in recipes.',
        confirmLabel: 'Delete',
        danger: true,
        onConfirm: async () => {
          try {
            await removeItem(item.id);
            showToast(`Deleted "${item.name}".`, 'info');
          } catch (err) {
            showToast(err.message, 'error');
          }
        },
      });
    });
  });
}
