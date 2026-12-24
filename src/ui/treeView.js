import { escapeHtml, clampQty } from '../engine/validator.js';
import { calculateCraftingPlan, canCraftRecipe } from '../engine/calculator.js';
import { computeTreeLayout } from '../engine/graph.js';
import {
  updateTreeState,
  adjustItemStock,
  executeCraft,
  upsertProject,
} from '../state/store.js';
import { openModal, closeModal } from './modal.js';
import { showToast } from './toast.js';
import { icon } from './icons.js';

// Persist pan offsets outside full DOM re-renders for smooth interaction
let panState = { x: 24, y: 24, zoom: 1, itemId: null };

function collectAllExpandableIds(node, acc = []) {
  if (!node) return acc;
  if (node.children && node.children.length > 0) {
    acc.push(node.nodeId);
    for (const child of node.children) {
      collectAllExpandableIds(child, acc);
    }
  }
  return acc;
}

function findNodeById(node, nodeId) {
  if (!node) return null;
  if (node.nodeId === nodeId) return node;
  for (const child of node.children || []) {
    const found = findNodeById(child, nodeId);
    if (found) return found;
  }
  return null;
}

function buildCurvePath(edge, orientation) {
  const { fromX, fromY, toX, toY } = edge;
  if (orientation === 'horizontal') {
    const dx = Math.max(40, (toX - fromX) * 0.52);
    return `M ${fromX} ${fromY} C ${fromX + dx} ${fromY}, ${toX - dx} ${toY}, ${toX} ${toY}`;
  }
  const dy = Math.max(36, (toY - fromY) * 0.52);
  return `M ${fromX} ${fromY} C ${fromX} ${fromY + dy}, ${toX} ${toY - dy}, ${toX} ${toY}`;
}

function formatDuration(sec) {
  const s = Math.max(0, Math.round(sec || 0));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
}

function statusLabel(status) {
  if (status === 'satisfied') return 'In Stock';
  if (status === 'craftable') return 'Ready';
  if (status === 'partial') return 'Partial';
  if (status === 'cycle') return 'Cycle';
  return 'Missing';
}

export function renderTreeView(container, state, { onOpenEditRecipe, onOpenNewRecipe }) {
  if (!state.items.length) {
    container.innerHTML = `
      <div class="empty-state view-enter">
        <span class="empty-icon">${icon('tree', 'icon icon-lg')}</span>
        <h2>No items to visualize yet</h2>
        <p>Create resources and crafting recipes to explore interactive multi-tier dependency trees.</p>
        <button type="button" class="btn btn-primary" data-tree-new-recipe>Create First Recipe</button>
      </div>
    `;
    container.querySelector('[data-tree-new-recipe]')?.addEventListener('click', onOpenNewRecipe);
    return;
  }

  const targetItem =
    state.items.find((i) => i.id === state.tree.targetItemId) || state.items[0];
  const targetQty = clampQty(state.tree.targetQty || 1, 1);

  const shouldAutoFit = panState.itemId !== targetItem.id;
  if (shouldAutoFit) {
    panState = { x: 28, y: 28, zoom: state.tree.zoom || 1, itemId: targetItem.id };
  }

  const plan = calculateCraftingPlan({
    targets: [{ itemId: targetItem.id, qty: targetQty }],
    items: state.items,
    recipes: state.recipes,
    useInventory: state.tree.useInventory,
  });

  const collapsedSet = new Set(state.tree.collapsedNodeIds || []);
  const layout = computeTreeLayout(plan.root, {
    orientation: state.tree.orientation,
    collapsedNodeIds: collapsedSet,
    verticalGap: 18,
  });

  const selectedNode =
    (state.tree.selectedNodeId && findNodeById(plan.root, state.tree.selectedNodeId)) ||
    plan.root;
  const selectedItem = state.items.find((i) => i.id === selectedNode.itemId);
  const selectedRecipe = state.recipes.find((r) => r.outputItemId === selectedNode.itemId) || null;
  const rootRecipe = state.recipes.find((r) => r.outputItemId === targetItem.id) || null;
  const canCraftTarget = rootRecipe ? canCraftRecipe(rootRecipe, 1, state.items) : { canCraft: false };

  const sortedItems = [...state.items].sort((a, b) => {
    const aHas = state.recipes.some((r) => r.outputItemId === a.id);
    const bHas = state.recipes.some((r) => r.outputItemId === b.id);
    if (aHas !== bHas) return aHas ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  container.innerHTML = `
    <div class="view-enter" style="display:flex;flex-direction:column;gap:14px">
      <div class="tree-toolbar" role="toolbar" aria-label="Crafting tree controls">
        <div class="tree-toolbar-group">
          <select id="tree-target-select" class="select tree-target-select" aria-label="Target item">
            ${sortedItems
              .map((item) => {
                const hasRec = state.recipes.some((r) => r.outputItemId === item.id);
                return `<option value="${escapeHtml(item.id)}" ${item.id === targetItem.id ? 'selected' : ''}>
                  ${escapeHtml(item.name)}${hasRec ? '' : ' (Raw)'}
                </option>`;
              })
              .join('')}
          </select>

          <div class="qty-control" aria-label="Target quantity">
            <button type="button" data-qty-delta="-1" aria-label="Decrease quantity">${icon('minus', 'icon icon-sm')}</button>
            <input id="tree-qty-input" type="number" min="1" max="9999" value="${targetQty}" aria-label="Quantity" />
            <button type="button" data-qty-delta="1" aria-label="Increase quantity">${icon('plus', 'icon icon-sm')}</button>
          </div>
          <div style="display:flex;gap:4px">
            <button type="button" class="btn btn-sm ${targetQty === 1 ? 'btn-primary' : ''}" data-qty-preset="1">×1</button>
            <button type="button" class="btn btn-sm ${targetQty === 5 ? 'btn-primary' : ''}" data-qty-preset="5">×5</button>
            <button type="button" class="btn btn-sm ${targetQty === 10 ? 'btn-primary' : ''}" data-qty-preset="10">×10</button>
          </div>
        </div>

        <div class="tree-toolbar-group">
          <button type="button" class="btn btn-sm ${state.tree.useInventory ? 'btn-success' : ''}" data-toggle-inv title="Subtract owned stock from tree calculations">
            Use Inventory: ${state.tree.useInventory ? 'ON' : 'OFF'}
          </button>
          <button type="button" class="btn btn-sm ${state.tree.highlightBottlenecks ? 'btn-danger' : ''}" data-toggle-bottlenecks title="Highlight missing raw resources">
            Bottlenecks
          </button>
          <button type="button" class="btn btn-sm" data-toggle-orient title="Switch tree layout direction">
            ${state.tree.orientation === 'horizontal' ? 'Left → Right' : 'Top → Down'}
          </button>
          <button type="button" class="btn btn-sm" data-expand-all>Expand All</button>
          <button type="button" class="btn btn-sm" data-collapse-sub>Collapse</button>
          <button type="button" class="btn btn-sm" data-save-project>
            ${icon('projects', 'icon icon-sm')}
            <span>Save Project</span>
          </button>
          ${
            rootRecipe
              ? `<button type="button" class="btn btn-sm btn-primary" data-craft-target ${canCraftTarget.canCraft ? '' : 'disabled'} title="${canCraftTarget.canCraft ? 'Craft 1 batch now' : 'Missing ingredients in inventory'}">
                  ${icon('hammer', 'icon icon-sm')}
                  <span>Craft ×${rootRecipe.outputQty}</span>
                </button>`
              : ''
          }
        </div>
      </div>

      ${
        plan.warnings.length
          ? `<div class="form-error">${icon('alert', 'icon icon-sm')} ${escapeHtml(plan.warnings[0])}</div>`
          : ''
      }

      <div class="tree-workspace">
        <div class="tree-viewport" id="tree-viewport" tabindex="0" aria-label="Interactive crafting dependency tree canvas. Drag to pan, scroll to zoom.">
          <div class="tree-legend" aria-hidden="true">
            <span><span class="legend-dot satisfied"></span>In Stock</span>
            <span><span class="legend-dot craftable"></span>Ready</span>
            <span><span class="legend-dot partial"></span>Partial</span>
            <span><span class="legend-dot missing"></span>Missing</span>
          </div>

          <div
            class="tree-stage"
            id="tree-stage"
            style="width:${layout.width}px;height:${layout.height}px;transform:translate(${panState.x}px, ${panState.y}px) scale(${panState.zoom})"
          >
            <svg class="tree-edges-svg" width="${layout.width}" height="${layout.height}" aria-hidden="true">
              ${layout.edges
                .map((edge) => {
                  const midX = (edge.fromX + edge.toX) / 2;
                  const midY = (edge.fromY + edge.toY) / 2;
                  const label = `×${edge.qty}`;
                  const pillW = Math.max(30, label.length * 7 + 12);
                  return `
                    <path class="tree-edge status-${edge.status}" d="${buildCurvePath(edge, layout.orientation)}" />
                    <rect class="tree-edge-label-bg" x="${midX - pillW / 2}" y="${midY - 10}" width="${pillW}" height="20" rx="10" />
                    <text class="tree-edge-label-text" x="${midX}" y="${midY}">${escapeHtml(label)}</text>
                  `;
                })
                .join('')}
            </svg>

            ${layout.nodes
              .map((ln) => {
                const n = ln.node;
                const isSelected = selectedNode.nodeId === n.nodeId;
                const isBottleneck =
                  state.tree.highlightBottlenecks && n.isRaw && n.toAcquire > 0;
                const showCollapse = ln.hasChildren;
                return `
                  <div
                    class="tree-node status-${n.status} ${n.isRoot ? 'root-node' : ''} ${isSelected ? 'selected' : ''} ${isBottleneck ? 'bottleneck' : ''}"
                    style="left:${ln.x}px;top:${ln.y}px"
                    data-node-id="${escapeHtml(n.nodeId)}"
                    role="button"
                    tabindex="0"
                    aria-label="${escapeHtml(n.name)}: need ${n.recipeNeeded}, own ${n.owned}, ${statusLabel(n.status)}"
                  >
                    <div class="tree-node-top">
                      <div class="tree-node-identity">
                        <span class="tree-node-icon">${icon(n.icon, 'icon icon-sm')}</span>
                        <div style="min-width:0">
                          <div class="tree-node-title" title="${escapeHtml(n.name)}">${escapeHtml(n.name)}</div>
                          <div class="tree-node-sub">${escapeHtml(n.isRaw ? 'Raw Material' : n.station || 'Workbench')}</div>
                        </div>
                      </div>
                      <span class="tree-tag status-${n.status}">${statusLabel(n.status)}</span>
                    </div>

                    <div class="tree-node-stats">
                      <span class="tree-stat-need">Need ${n.recipeNeeded}</span>
                      <span class="muted">Own ${n.owned}</span>
                      ${
                        n.toAcquire > 0
                          ? `<span class="tree-stat-short">-${n.toAcquire}</span>`
                          : `<span class="tree-stat-ok">${icon('check', 'icon icon-sm')}</span>`
                      }
                    </div>

                    <div class="tree-node-footer">
                      <div class="tree-node-tags">
                        <span class="tree-tag mono">T${n.depth}</span>
                        ${
                          !n.isRaw && n.outputQty > 1
                            ? `<span class="tree-tag mono">Yield ×${n.outputQty}</span>`
                            : ''
                        }
                        ${
                          n.craftsNeeded > 0
                            ? `<span class="tree-tag mono">${n.craftsNeeded} craft${n.craftsNeeded === 1 ? '' : 's'}</span>`
                            : ''
                        }
                        ${
                          n.surplus > 0
                            ? `<span class="tree-tag mono">+${n.surplus} extra</span>`
                            : ''
                        }
                      </div>
                    </div>

                    ${
                      showCollapse
                        ? `<button
                            type="button"
                            class="tree-collapse-btn ${layout.orientation === 'vertical' ? 'vertical' : ''}"
                            data-collapse-node="${escapeHtml(n.nodeId)}"
                            title="${ln.isCollapsed ? 'Expand branch' : 'Collapse branch'}"
                            aria-label="${ln.isCollapsed ? `Expand ${n.name}` : `Collapse ${n.name}`}"
                          >${ln.isCollapsed ? `+${ln.hiddenDescendantCount}` : '−'}</button>`
                        : ''
                    }
                  </div>
                `;
              })
              .join('')}
          </div>

          <div class="tree-floating-controls" role="group" aria-label="Zoom controls">
            <button type="button" class="btn btn-icon btn-sm" data-zoom-out aria-label="Zoom out">${icon('minus', 'icon icon-sm')}</button>
            <span class="mono" id="zoom-readout" style="min-width:44px;text-align:center;font-size:12px">${Math.round(panState.zoom * 100)}%</span>
            <button type="button" class="btn btn-icon btn-sm" data-zoom-in aria-label="Zoom in">${icon('plus', 'icon icon-sm')}</button>
            <button type="button" class="btn btn-sm" data-zoom-fit title="Fit tree to view">
              ${icon('fit', 'icon icon-sm')}
              <span>Fit</span>
            </button>
          </div>
        </div>

        <aside class="tree-inspector" aria-label="Selected node details">
          <div style="display:flex;align-items:center;gap:10px">
            <span class="item-avatar">${icon(selectedNode.icon, 'icon')}</span>
            <div style="min-width:0;flex:1">
              <h3 style="font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(selectedNode.name)}</h3>
              <div class="muted" style="font-size:12px">
                ${escapeHtml(selectedNode.category)} · ${selectedNode.isRaw ? 'Base Resource' : escapeHtml(selectedNode.station || 'Workbench')}
              </div>
            </div>
            <span class="badge badge-${selectedNode.status}">${statusLabel(selectedNode.status)}</span>
          </div>

          ${
            selectedItem?.description
              ? `<p class="secondary" style="font-size:12.5px">${escapeHtml(selectedItem.description)}</p>`
              : ''
          }

          <div class="inspector-stat-grid">
            <div class="inspector-stat-box">
              <div class="label">Required</div>
              <div class="val">${selectedNode.recipeNeeded}</div>
            </div>
            <div class="inspector-stat-box">
              <div class="label">Owned</div>
              <div class="val">${selectedNode.owned}</div>
            </div>
            <div class="inspector-stat-box">
              <div class="label">Needed</div>
              <div class="val" style="color:${selectedNode.toAcquire > 0 ? 'var(--status-missing)' : 'var(--status-satisfied)'}">${selectedNode.toAcquire}</div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;padding:10px 12px;border-radius:var(--radius-sm);background:var(--bg-surface-muted);border:1px solid var(--border-subtle)">
            <div class="field-label">Adjust Inventory Stock</div>
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
              <button type="button" class="btn btn-sm" data-insp-stock="-1">−1</button>
              <input id="insp-stock-input" type="number" min="0" class="input stock-input" value="${selectedNode.owned}" aria-label="Owned stock" />
              <button type="button" class="btn btn-sm" data-insp-stock="1">+1</button>
              <button type="button" class="btn btn-sm" data-insp-stock="5">+5</button>
              ${
                selectedNode.toAcquire > 0
                  ? `<button type="button" class="btn btn-success btn-sm" data-insp-stock="${selectedNode.toAcquire}">Fill</button>`
                  : ''
              }
            </div>
          </div>

          ${
            selectedRecipe
              ? `<div style="display:flex;flex-direction:column;gap:8px">
                  <div style="display:flex;align-items:center;justify-content:space-between">
                    <span class="field-label">Recipe (${escapeHtml(selectedRecipe.station)})</span>
                    <span class="muted mono" style="font-size:11px">Yield ×${selectedRecipe.outputQty} · ${formatDuration(selectedRecipe.craftTimeSec)}</span>
                  </div>
                  <div class="item-chip-list">
                    ${selectedRecipe.ingredients
                      .map((ing) => {
                        const item = state.items.find((i) => i.id === ing.itemId);
                        return `<span class="item-chip mono">${escapeHtml(item?.name || ing.itemId)} <strong>×${ing.qty}</strong></span>`;
                      })
                      .join('')}
                  </div>
                  ${
                    selectedRecipe.steps?.length
                      ? `<ol class="steps-list">
                          ${selectedRecipe.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
                        </ol>`
                      : ''
                  }
                  ${
                    selectedRecipe.diffSummary?.length
                      ? `<div class="diff-box">
                          <div class="field-label" style="color:var(--status-partial)">Mod Diff (${escapeHtml(selectedRecipe.modName || 'Mod')})</div>
                          <ul style="margin:4px 0 0;padding-left:16px;font-size:11.5px">
                            ${selectedRecipe.diffSummary.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
                          </ul>
                        </div>`
                      : ''
                  }
                  ${
                    selectedRecipe.versionDiff?.changes?.length
                      ? `<div class="diff-box version">
                          <div class="field-label" style="color:var(--status-craftable)">Diff vs ${escapeHtml(selectedRecipe.versionDiff.comparedVersion)}</div>
                          <ul style="margin:4px 0 0;padding-left:16px;font-size:11.5px">
                            ${selectedRecipe.versionDiff.changes.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
                          </ul>
                        </div>`
                      : ''
                  }
                  ${
                    selectedRecipe.enchantingInfo || selectedItem?.enchantingInfo
                      ? `<div class="muted" style="font-size:11.5px"><strong>Enchanting:</strong> ${escapeHtml(selectedRecipe.enchantingInfo || selectedItem.enchantingInfo)}</div>`
                      : ''
                  }
                  ${
                    selectedRecipe.sourceUrl
                      ? `<div style="font-size:11.5px;display:flex;justify-content:space-between;align-items:center;gap:6px">
                          <span class="muted mono">${selectedRecipe.verified ? `Verified ${escapeHtml(selectedRecipe.verifiedAt)}` : 'Unverified'}</span>
                          <a href="${escapeHtml(selectedRecipe.sourceUrl)}" target="_blank" rel="noopener noreferrer" class="source-link">Source ↗</a>
                        </div>`
                      : ''
                  }
                  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
                    <button type="button" class="btn btn-sm btn-primary" data-insp-craft ${canCraftRecipe(selectedRecipe, 1, state.items).canCraft ? '' : 'disabled'}>
                      ${icon('hammer', 'icon icon-sm')}
                      <span>Craft ×${selectedRecipe.outputQty}</span>
                    </button>
                    <button type="button" class="btn btn-sm" data-insp-edit-recipe="${escapeHtml(selectedRecipe.id)}">
                      ${icon('edit', 'icon icon-sm')}
                      <span>Edit Recipe</span>
                    </button>
                  </div>
                </div>`
              : `<div class="muted" style="font-size:12.5px">This is a raw base resource with no crafting recipe.</div>`
          }

          ${
            !selectedNode.isRoot
              ? `<button type="button" class="btn btn-sm" data-focus-node="${escapeHtml(selectedNode.itemId)}">
                  ${icon('tree', 'icon icon-sm')}
                  <span>Inspect as Root Target</span>
                </button>`
              : ''
          }
        </aside>
      </div>

      <div class="tree-summary-grid">
        <section class="card">
          <div class="card-header">
            <h2 class="card-title">${icon('resources', 'icon icon-sm')} Total Raw Resource Requirements</h2>
            <span class="badge ${plan.summary.totalRawDeficit === 0 ? 'badge-satisfied' : 'badge-partial'} mono">
              ${plan.summary.readinessPct}% ready
            </span>
          </div>
          ${
            plan.rawTotals.length === 0
              ? `<p class="muted" style="font-size:13px">Target is already satisfied from inventory.</p>`
              : `<div class="list-stack" style="max-height:280px;overflow-y:auto">
                  ${plan.rawTotals
                    .map(
                      (r) => `
                    <div class="list-row">
                      <div style="min-width:0">
                        <div style="font-weight:600">${escapeHtml(r.name)}</div>
                        <div class="muted mono" style="font-size:11.5px">
                          Need ${r.totalNeeded} · Own ${r.owned}
                          ${r.deficit > 0 ? ` · <span style="color:var(--status-missing)">Short ${r.deficit}</span>` : ' · <span style="color:var(--status-satisfied)">OK</span>'}
                        </div>
                      </div>
                      ${
                        r.deficit > 0
                          ? `<button type="button" class="btn btn-success btn-sm" data-sum-fill="${escapeHtml(r.itemId)}" data-amount="${r.deficit}">+${r.deficit}</button>`
                          : `<span class="badge badge-satisfied">${icon('check', 'icon icon-sm')}</span>`
                      }
                    </div>
                  `,
                    )
                    .join('')}
                </div>`
          }
        </section>

        <section class="card">
          <div class="card-header">
            <h2 class="card-title">${icon('hammer', 'icon icon-sm')} Ordered Crafting Stages</h2>
            <span class="muted mono" style="font-size:12px">${plan.summary.totalCraftsRemaining} crafts · ${formatDuration(plan.summary.totalTimeSec)}</span>
          </div>
          ${
            plan.steps.length === 0
              ? `<p class="muted" style="font-size:13px">No crafting steps needed — target is ready or is a raw material.</p>`
              : `<div class="list-stack" style="max-height:280px;overflow-y:auto">
                  ${plan.steps
                    .map(
                      (step, idx) => `
                    <div class="list-row">
                      <div style="min-width:0">
                        <div style="font-weight:600">${idx + 1}. ${escapeHtml(step.outputItemName)} <span class="muted mono">×${step.totalProduced}</span></div>
                        <div class="muted" style="font-size:11.5px">
                          ${escapeHtml(step.station)} · ${step.craftsNeeded} batch${step.craftsNeeded === 1 ? '' : 'es'} · Tier ${step.depth}
                        </div>
                      </div>
                      <button
                        type="button"
                        class="btn btn-sm ${step.canCraftOne ? 'btn-primary' : ''}"
                        data-step-craft="${escapeHtml(step.recipeId)}"
                        ${step.canCraftOne ? '' : 'disabled'}
                      >
                        Craft
                      </button>
                    </div>
                  `,
                    )
                    .join('')}
                </div>`
          }
        </section>
      </div>
    </div>
  `;

  // ---- Wire Controls ----
  const viewport = container.querySelector('#tree-viewport');
  const stage = container.querySelector('#tree-stage');
  const zoomReadout = container.querySelector('#zoom-readout');

  function applyTransform() {
    if (stage) {
      stage.style.transform = `translate(${panState.x}px, ${panState.y}px) scale(${panState.zoom})`;
    }
    if (zoomReadout) {
      zoomReadout.textContent = `${Math.round(panState.zoom * 100)}%`;
    }
  }

  function fitToView() {
    if (!viewport) return;
    const rect = viewport.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const scaleX = (rect.width - 36) / layout.width;
    const scaleY = (rect.height - 48) / layout.height;
    const nextZoom = Math.max(0.08, Math.min(1.05, Math.min(scaleX, scaleY)));
    panState.zoom = Math.round(nextZoom * 100) / 100;
    panState.x = Math.max(8, Math.round((rect.width - layout.width * panState.zoom) / 2));
    panState.y = Math.max(8, Math.round((rect.height - layout.height * panState.zoom) / 2));
    applyTransform();
  }

  function focusRootNode() {
    if (!viewport) return;
    const rect = viewport.getBoundingClientRect();
    const rootLayout = layout.nodes.find((ln) => ln.node.isRoot);
    if (!rect.width || !rect.height || !rootLayout) return;
    // If the whole tree fits comfortably above 42%, fit everything; otherwise frame root + first tiers nicely.
    const fitScale = Math.min((rect.width - 36) / layout.width, (rect.height - 48) / layout.height);
    if (fitScale >= 0.42) {
      fitToView();
      return;
    }
    panState.zoom = 0.72;
    panState.x = 28 - rootLayout.x * panState.zoom;
    panState.y = Math.round(rect.height / 2 - (rootLayout.y + rootLayout.height / 2) * panState.zoom);
    applyTransform();
  }

  if (shouldAutoFit) {
    globalThis.requestAnimationFrame(focusRootNode);
  }

  // Panning via pointer events
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let originX = 0;
  let originY = 0;

  viewport?.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.tree-node, .tree-floating-controls, .tree-legend')) return;
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    originX = panState.x;
    originY = panState.y;
    viewport.classList.add('panning');
    viewport.setPointerCapture(e.pointerId);
  });

  viewport?.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    panState.x = originX + (e.clientX - startX);
    panState.y = originY + (e.clientY - startY);
    applyTransform();
  });

  viewport?.addEventListener('pointerup', (e) => {
    if (!dragging) return;
    dragging = false;
    viewport.classList.remove('panning');
    try {
      viewport.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  });

  viewport?.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      panState.zoom = Math.max(0.08, Math.min(2, Math.round((panState.zoom + delta) * 100) / 100));
      applyTransform();
    },
    { passive: false },
  );

  container.querySelector('[data-zoom-in]')?.addEventListener('click', () => {
    panState.zoom = Math.min(2, Math.round((panState.zoom + 0.15) * 100) / 100);
    applyTransform();
  });
  container.querySelector('[data-zoom-out]')?.addEventListener('click', () => {
    panState.zoom = Math.max(0.08, Math.round((panState.zoom - 0.15) * 100) / 100);
    applyTransform();
  });
  container.querySelector('[data-zoom-fit]')?.addEventListener('click', fitToView);

  container.querySelector('#tree-target-select')?.addEventListener('change', (e) => {
    updateTreeState({
      targetItemId: e.target.value,
      collapsedNodeIds: [],
      selectedNodeId: null,
      selectedItemId: e.target.value,
    });
  });

  container.querySelector('#tree-qty-input')?.addEventListener('change', (e) => {
    updateTreeState({ targetQty: clampQty(e.target.value, 1, 9999) });
  });

  container.querySelectorAll('[data-qty-delta]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const d = Number(btn.getAttribute('data-qty-delta') || 0);
      updateTreeState({ targetQty: clampQty(targetQty + d, 1, 9999) });
    });
  });

  container.querySelectorAll('[data-qty-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      updateTreeState({ targetQty: Number(btn.getAttribute('data-qty-preset') || 1) });
    });
  });

  container.querySelector('[data-toggle-inv]')?.addEventListener('click', () => {
    updateTreeState({ useInventory: !state.tree.useInventory });
  });
  container.querySelector('[data-toggle-bottlenecks]')?.addEventListener('click', () => {
    updateTreeState({ highlightBottlenecks: !state.tree.highlightBottlenecks });
  });
  container.querySelector('[data-toggle-orient]')?.addEventListener('click', () => {
    const next = state.tree.orientation === 'horizontal' ? 'vertical' : 'horizontal';
    updateTreeState({ orientation: next });
  });
  container.querySelector('[data-expand-all]')?.addEventListener('click', () => {
    updateTreeState({ collapsedNodeIds: [] });
  });
  container.querySelector('[data-collapse-sub]')?.addEventListener('click', () => {
    const ids = collectAllExpandableIds(plan.root).filter((id) => id !== plan.root.nodeId);
    updateTreeState({ collapsedNodeIds: ids });
  });

  container.querySelectorAll('[data-collapse-node]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-collapse-node');
      const next = new Set(state.tree.collapsedNodeIds || []);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      updateTreeState({ collapsedNodeIds: Array.from(next) });
    });
  });

  container.querySelectorAll('[data-node-id]').forEach((nodeEl) => {
    const select = () => {
      const id = nodeEl.getAttribute('data-node-id');
      updateTreeState({ selectedNodeId: id });
    };
    nodeEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-collapse-node]')) return;
      select();
    });
    nodeEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        select();
      }
    });
  });

  container.querySelector('#insp-stock-input')?.addEventListener('change', async (e) => {
    await adjustItemStock(selectedNode.itemId, clampQty(e.target.value, 0), true);
    showToast(`Updated ${selectedNode.name} stock.`, 'success');
  });

  container.querySelectorAll('[data-insp-stock]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const delta = Number(btn.getAttribute('data-insp-stock') || 0);
      await adjustItemStock(selectedNode.itemId, delta, false);
      showToast(`Adjusted ${selectedNode.name} by ${delta > 0 ? '+' : ''}${delta}.`, 'info');
    });
  });

  container.querySelector('[data-insp-craft]')?.addEventListener('click', async () => {
    if (!selectedRecipe) return;
    try {
      const res = await executeCraft(selectedRecipe.id, 1);
      showToast(`Crafted ${res.produced}× ${selectedNode.name}!`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  container.querySelector('[data-craft-target]')?.addEventListener('click', async () => {
    if (!rootRecipe) return;
    try {
      const res = await executeCraft(rootRecipe.id, 1);
      showToast(`Crafted ${res.produced}× ${targetItem.name}!`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  container.querySelector('[data-insp-edit-recipe]')?.addEventListener('click', (e) => {
    const recId = e.currentTarget.getAttribute('data-insp-edit-recipe');
    const recipe = state.recipes.find((r) => r.id === recId);
    if (recipe) onOpenEditRecipe(recipe);
  });

  container.querySelector('[data-focus-node]')?.addEventListener('click', (e) => {
    const id = e.currentTarget.getAttribute('data-focus-node');
    updateTreeState({ targetItemId: id, collapsedNodeIds: [], selectedNodeId: null });
  });

  container.querySelectorAll('[data-sum-fill]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-sum-fill');
      const amt = Number(btn.getAttribute('data-amount') || 0);
      await adjustItemStock(id, amt, false);
      showToast(`Added +${amt} to inventory.`, 'success');
    });
  });

  container.querySelectorAll('[data-step-craft]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const recipeId = btn.getAttribute('data-step-craft');
      try {
        const res = await executeCraft(recipeId, 1);
        showToast(`Crafted ${res.produced}× via ${res.recipe.name}.`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  container.querySelector('[data-save-project]')?.addEventListener('click', () => {
    openModal({
      title: 'Save Crafting Tree as Project',
      bodyHtml: `
        <div class="field">
          <label class="field-label" for="save-proj-name">Project Name</label>
          <input id="save-proj-name" class="input" value="${escapeHtml(`Craft ${targetQty}× ${targetItem.name}`)}" maxlength="90" />
        </div>
        <div class="field">
          <label class="field-label" for="save-proj-priority">Priority</label>
          <select id="save-proj-priority" class="select">
            <option value="high">High</option>
            <option value="medium" selected>Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn" data-sp-cancel>Cancel</button>
        <button type="button" class="btn btn-primary" data-sp-save>Save Project</button>
      `,
      onMount(panel) {
        panel.querySelector('[data-sp-cancel]')?.addEventListener('click', closeModal);
        panel.querySelector('[data-sp-save]')?.addEventListener('click', async () => {
          const name = panel.querySelector('#save-proj-name').value.trim();
          const priority = panel.querySelector('#save-proj-priority').value;
          try {
            await upsertProject({
              name: name || `Craft ${targetItem.name}`,
              description: `Saved from visual crafting tree (${targetQty}× ${targetItem.name}).`,
              priority,
              status: 'active',
              goals: [{ itemId: targetItem.id, targetQty, completedQty: 0 }],
            });
            closeModal();
            showToast('Saved to Projects!', 'success');
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      },
    });
  });
}
