import { escapeHtml, generateId } from '../engine/validator.js';
import { calculateProjectMetrics } from '../engine/calculator.js';
import {
  getState,
  updateFilters,
  upsertProject,
  updateProjectGoalProgress,
  removeProject,
  executeCraft,
  openItemInTree,
} from '../state/store.js';
import { openModal, closeModal, confirmDialog } from './modal.js';
import { showToast } from './toast.js';
import { icon } from './icons.js';

export function openProjectModal(existingProject = null) {
  const state = getState();
  const isEdit = Boolean(existingProject);
  const initialGoals = existingProject?.goals?.length
    ? existingProject.goals
    : [{ itemId: state.items[0]?.id || '', targetQty: 1, completedQty: 0 }];

  const renderOptions = (selectedId) =>
    state.items
      .map(
        (i) =>
          `<option value="${escapeHtml(i.id)}" ${i.id === selectedId ? 'selected' : ''}>${escapeHtml(i.name)}</option>`,
      )
      .join('');

  const buildGoalRow = (g) => `
    <div class="form-row-dynamic" data-goal-row>
      <select class="select" data-goal-item>${renderOptions(g.itemId)}</select>
      <input type="number" class="input mono" min="1" data-goal-qty value="${g.targetQty || 1}" aria-label="Target quantity" />
      <button type="button" class="btn btn-ghost btn-icon btn-sm" data-goal-remove aria-label="Remove goal">${icon('trash', 'icon icon-sm')}</button>
    </div>
  `;

  openModal({
    title: isEdit ? 'Edit Crafting Project' : 'New Crafting Project',
    wide: true,
    bodyHtml: `
      <div id="proj-form-error" class="form-error" style="display:none"></div>
      <div class="form-grid">
        <div class="field">
          <label class="field-label" for="proj-name">Project Name</label>
          <input id="proj-name" class="input" value="${escapeHtml(existingProject?.name || '')}" placeholder="e.g. Citadel Expansion" />
        </div>
        <div class="form-grid" style="gap:8px">
          <div class="field">
            <label class="field-label" for="proj-priority">Priority</label>
            <select id="proj-priority" class="select">
              ${['high', 'medium', 'low']
                .map(
                  (p) =>
                    `<option value="${p}" ${(existingProject?.priority || 'medium') === p ? 'selected' : ''}>${p[0].toUpperCase() + p.slice(1)}</option>`,
                )
                .join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="proj-status">Status</label>
            <select id="proj-status" class="select">
              ${['active', 'paused', 'completed']
                .map(
                  (s) =>
                    `<option value="${s}" ${(existingProject?.status || 'active') === s ? 'selected' : ''}>${s[0].toUpperCase() + s.slice(1)}</option>`,
                )
                .join('')}
            </select>
          </div>
        </div>
      </div>

      <div class="field">
        <label class="field-label" for="proj-desc">Description</label>
        <textarea id="proj-desc" class="textarea" placeholder="Optional notes about what this crafting project unlocks.">${escapeHtml(existingProject?.description || '')}</textarea>
      </div>

      <div class="field">
        <div style="display:flex;align-items:center;justify-content:space-between">
          <label class="field-label">Crafting Goals</label>
          <button type="button" class="btn btn-sm" data-add-goal>${icon('plus', 'icon icon-sm')} Add Goal</button>
        </div>
        <div id="proj-goal-list" class="list-stack" style="gap:8px">
          ${initialGoals.map((g) => buildGoalRow(g)).join('')}
        </div>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn" data-proj-cancel>Cancel</button>
      <button type="button" class="btn btn-primary" data-proj-save>${isEdit ? 'Save Project' : 'Create Project'}</button>
    `,
    onMount(panel) {
      const errBox = panel.querySelector('#proj-form-error');
      const goalList = panel.querySelector('#proj-goal-list');

      const bindRemove = () => {
        goalList.querySelectorAll('[data-goal-remove]').forEach((btn) => {
          btn.onclick = () => {
            if (goalList.querySelectorAll('[data-goal-row]').length <= 1) return;
            btn.closest('[data-goal-row]')?.remove();
          };
        });
      };
      bindRemove();

      panel.querySelector('[data-add-goal]')?.addEventListener('click', () => {
        const wrap = document.createElement('div');
        wrap.innerHTML = buildGoalRow({ itemId: state.items[0]?.id || '', targetQty: 1 });
        goalList.appendChild(wrap.firstElementChild);
        bindRemove();
      });

      panel.querySelector('[data-proj-cancel]')?.addEventListener('click', closeModal);
      panel.querySelector('[data-proj-save]')?.addEventListener('click', async () => {
        const goals = Array.from(goalList.querySelectorAll('[data-goal-row]')).map((row) => {
          const itemId = row.querySelector('[data-goal-item]').value;
          const targetQty = Number(row.querySelector('[data-goal-qty]').value || 1);
          const prev = existingProject?.goals?.find((g) => g.itemId === itemId);
          return {
            itemId,
            targetQty,
            completedQty: Math.min(targetQty, prev?.completedQty || 0),
          };
        });

        try {
          await upsertProject({
            id: existingProject?.id || generateId('proj'),
            name: panel.querySelector('#proj-name').value.trim(),
            description: panel.querySelector('#proj-desc').value.trim(),
            priority: panel.querySelector('#proj-priority').value,
            status: panel.querySelector('#proj-status').value,
            goals,
          });
          closeModal();
          showToast(isEdit ? 'Project updated.' : 'Project created.', 'success');
        } catch (err) {
          errBox.textContent = err.message;
          errBox.style.display = 'block';
        }
      });
    },
  });
}

export function renderProjectsView(container, state) {
  const filter = state.filters.projectFilter || 'all';
  const filtered = state.projects.filter((p) => {
    if (filter === 'all') return true;
    return p.status === filter;
  });

  const tabs = [
    { id: 'all', label: `All (${state.projects.length})` },
    { id: 'active', label: `Active (${state.projects.filter((p) => p.status === 'active').length})` },
    { id: 'paused', label: `Paused (${state.projects.filter((p) => p.status === 'paused').length})` },
    { id: 'completed', label: `Completed (${state.projects.filter((p) => p.status === 'completed').length})` },
  ];

  container.innerHTML = `
    <div class="view-enter">
      <div class="page-header">
        <div>
          <h1 class="page-title">Crafting Projects</h1>
          <p class="page-subtitle">Manage multiple simultaneous crafting goals, track progress, and execute ready craft steps.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" data-proj-new>
            ${icon('plus', 'icon icon-sm')}
            <span>New Project</span>
          </button>
        </div>
      </div>

      <div class="toolbar">
        <div class="toolbar-group">
          ${tabs
            .map(
              (t) => `<button type="button" class="chip ${filter === t.id ? 'active' : ''}" data-proj-filter="${t.id}">${escapeHtml(t.label)}</button>`,
            )
            .join('')}
        </div>
      </div>

      ${
        filtered.length === 0
          ? `<div class="empty-state">
              <span class="empty-icon">${icon('projects', 'icon icon-lg')}</span>
              <h3>No projects in this view</h3>
              <p>Create a crafting project to combine multiple item goals and automatically track remaining resources.</p>
              <button type="button" class="btn btn-primary" data-proj-new>Create Project</button>
            </div>`
          : `<div class="projects-grid">
              ${filtered
                .map((proj) => {
                  const metrics = calculateProjectMetrics(proj, state.items, state.recipes);
                  const priorityBadge =
                    proj.priority === 'high'
                      ? 'badge-missing'
                      : proj.priority === 'low'
                        ? ''
                        : 'badge-partial';
                  return `
                    <article class="card" style="display:flex;flex-direction:column;gap:14px">
                      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px">
                        <div style="min-width:0">
                          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                            <h3 style="font-size:17px">${escapeHtml(proj.name)}</h3>
                            <span class="badge ${priorityBadge}">${escapeHtml(proj.priority)}</span>
                            <span class="badge ${proj.status === 'completed' ? 'badge-satisfied' : ''}">${escapeHtml(proj.status)}</span>
                          </div>
                          ${
                            proj.description
                              ? `<p class="secondary" style="font-size:12.5px;margin-top:4px">${escapeHtml(proj.description)}</p>`
                              : ''
                          }
                        </div>
                        <div style="display:flex;gap:2px">
                          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-proj-edit="${escapeHtml(proj.id)}" aria-label="Edit project">${icon('edit', 'icon icon-sm')}</button>
                          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-proj-del="${escapeHtml(proj.id)}" aria-label="Delete project">${icon('trash', 'icon icon-sm')}</button>
                        </div>
                      </div>

                      <div>
                        <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px">
                          <span class="secondary">Overall Readiness</span>
                          <span class="mono" style="font-weight:700">${metrics.progressPct}%</span>
                        </div>
                        <div class="progress-track">
                          <div class="progress-fill ${metrics.progressPct >= 100 ? 'satisfied' : metrics.totalDeficitUnits === 0 ? 'craftable' : ''}" style="width:${metrics.progressPct}%"></div>
                        </div>
                      </div>

                      <div class="list-stack" style="gap:8px">
                        <div class="field-label">Goals (${metrics.totalCompletedUnits}/${metrics.totalTargetUnits})</div>
                        ${metrics.goalDetails
                          .map(
                            (g) => `
                          <div class="list-row">
                            <div style="display:flex;align-items:center;gap:8px;min-width:0">
                              <span class="item-avatar" style="width:28px;height:28px">${icon(g.icon, 'icon icon-sm')}</span>
                              <div style="min-width:0">
                                <div style="font-weight:600;font-size:13px">${escapeHtml(g.name)}</div>
                                <div class="muted mono" style="font-size:11px">${g.completedQty} / ${g.targetQty} done</div>
                              </div>
                            </div>
                            <div style="display:flex;align-items:center;gap:4px">
                              <button type="button" class="btn btn-sm btn-icon" data-goal-step="${escapeHtml(proj.id)}" data-item="${escapeHtml(g.itemId)}" data-next="${Math.max(0, g.completedQty - 1)}" ${g.completedQty <= 0 ? 'disabled' : ''}>−</button>
                              <button type="button" class="btn btn-sm btn-icon" data-goal-step="${escapeHtml(proj.id)}" data-item="${escapeHtml(g.itemId)}" data-next="${Math.min(g.targetQty, g.completedQty + 1)}" ${g.completedQty >= g.targetQty ? 'disabled' : ''}>+</button>
                              <button type="button" class="btn btn-ghost btn-icon btn-sm" data-proj-tree="${escapeHtml(g.itemId)}" data-qty="${Math.max(1, g.remainingQty)}" title="Open remaining requirement in tree">${icon('tree', 'icon icon-sm')}</button>
                            </div>
                          </div>
                        `,
                          )
                          .join('')}
                      </div>

                      ${
                        metrics.missingRaw.length > 0
                          ? `<div>
                              <div class="field-label" style="margin-bottom:6px">Remaining Raw Materials Needed</div>
                              <div class="item-chip-list">
                                ${metrics.missingRaw
                                  .slice(0, 6)
                                  .map(
                                    (r) =>
                                      `<span class="item-chip mono" style="border-color:color-mix(in srgb,var(--status-missing) 38%,transparent)">
                                        ${escapeHtml(r.name)} <strong style="color:var(--status-missing)">−${r.deficit}</strong>
                                      </span>`,
                                  )
                                  .join('')}
                                ${
                                  metrics.missingRaw.length > 6
                                    ? `<span class="item-chip muted">+${metrics.missingRaw.length - 6} more</span>`
                                    : ''
                                }
                              </div>
                            </div>`
                          : metrics.isGoalComplete
                            ? `<div class="badge badge-satisfied" style="align-self:flex-start">${icon('check', 'icon icon-sm')} Project Completed!</div>`
                            : `<div class="badge badge-craftable" style="align-self:flex-start">${icon('check', 'icon icon-sm')} All materials ready in inventory</div>`
                      }

                      ${
                        metrics.readySteps.length > 0
                          ? `<div style="border-top:1px solid var(--border-subtle);padding-top:10px;display:flex;flex-direction:column;gap:6px">
                              <div class="field-label">Ready Craft Steps</div>
                              ${metrics.readySteps
                                .slice(0, 3)
                                .map(
                                  (step) => `
                                <div class="list-row" style="padding:7px 10px">
                                  <span style="font-size:12.5px;font-weight:500">${escapeHtml(step.outputItemName)} <span class="muted mono">(+${step.outputQty})</span></span>
                                  <button type="button" class="btn btn-primary btn-sm" data-proj-craft="${escapeHtml(step.recipeId)}" data-proj-id="${escapeHtml(proj.id)}">
                                    Craft
                                  </button>
                                </div>
                              `,
                                )
                                .join('')}
                            </div>`
                          : ''
                      }
                    </article>
                  `;
                })
                .join('')}
            </div>`
      }
    </div>
  `;

  container.querySelectorAll('[data-proj-new]').forEach((btn) =>
    btn.addEventListener('click', () => {
      if (state.items.length === 0) {
        showToast('Add at least one resource before creating a project.', 'info');
        return;
      }
      openProjectModal(null);
    }),
  );
  container.querySelectorAll('[data-proj-filter]').forEach((btn) => {
    btn.addEventListener('click', () => updateFilters({ projectFilter: btn.getAttribute('data-proj-filter') }));
  });
  container.querySelectorAll('[data-proj-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const proj = state.projects.find((p) => p.id === btn.getAttribute('data-proj-edit'));
      if (proj) openProjectModal(proj);
    });
  });
  container.querySelectorAll('[data-proj-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const proj = state.projects.find((p) => p.id === btn.getAttribute('data-proj-del'));
      if (!proj) return;
      confirmDialog({
        title: `Delete "${proj.name}"?`,
        message: 'This project will be removed. Your inventory and recipes will remain unchanged.',
        confirmLabel: 'Delete Project',
        danger: true,
        onConfirm: async () => {
          await removeProject(proj.id);
          showToast(`Deleted "${proj.name}".`, 'info');
        },
      });
    });
  });
  container.querySelectorAll('[data-goal-step]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const projId = btn.getAttribute('data-goal-step');
      const itemId = btn.getAttribute('data-item');
      const next = Number(btn.getAttribute('data-next') || 0);
      await updateProjectGoalProgress(projId, itemId, next);
    });
  });
  container.querySelectorAll('[data-proj-tree]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openItemInTree(btn.getAttribute('data-proj-tree'), Number(btn.getAttribute('data-qty') || 1));
    });
  });
  container.querySelectorAll('[data-proj-craft]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const recipeId = btn.getAttribute('data-proj-craft');
      const projId = btn.getAttribute('data-proj-id');
      try {
        const res = await executeCraft(recipeId, 1, projId);
        showToast(`Crafted ${res.produced}× via ${res.recipe.name}!`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}
