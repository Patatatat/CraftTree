import { escapeHtml } from '../engine/validator.js';
import {
  getState,
  getExportJson,
  importJson,
  resetCurrentGameContext,
} from '../state/store.js';
import { openModal, closeModal, confirmDialog } from './modal.js';
import { showToast } from './toast.js';
import { icon } from './icons.js';

export function openDataManagementModal() {
  const state = getState();
  const ctx = state.gameContext;

  openModal({
    title: 'Backup, Import & Database Reset',
    wide: true,
    bodyHtml: `
      <div class="list-row">
        <div>
          <div style="font-weight:600">Current Database Context</div>
          <div class="muted" style="font-size:12px">
            ${escapeHtml(ctx.gameName)} · v${escapeHtml(ctx.version)}
            ${ctx.activeMods?.length ? ` · + ${escapeHtml(ctx.activeMods.map((m) => m.name).join(', '))}` : ' · Vanilla'}
          </div>
        </div>
        <a href="#/games" class="btn btn-sm" data-goto-games>Switch Game</a>
      </div>

      <div>
        <h4 style="margin-bottom:8px">Export / Import Progress &amp; Custom Recipes</h4>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-primary" data-export-json>
            ${icon('download', 'icon icon-sm')}
            <span>Export JSON Backup</span>
          </button>
          <label class="btn" style="cursor:pointer">
            ${icon('upload', 'icon icon-sm')}
            <span>Import JSON File</span>
            <input type="file" accept="application/json,.json" data-import-file class="sr-only" />
          </label>
        </div>
        <p class="muted" style="font-size:12px;margin-top:6px">
          Your inventory changes, custom recipes, and projects are stored per game/version/mod inside your browser’s IndexedDB.
        </p>
      </div>

      <div style="border-top:1px solid var(--border-subtle);padding-top:12px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <div>
          <div style="font-weight:600">Reset ${escapeHtml(ctx.shortName)} Progress</div>
          <div class="muted" style="font-size:12px">Clears your inventory edits, custom recipes, and projects for this game context and restores official defaults.</div>
        </div>
        <button type="button" class="btn btn-danger btn-sm" data-reset-ctx>Reset Context</button>
      </div>
    `,
    footerHtml: `<button type="button" class="btn" data-close-data>Done</button>`,
    onMount(panel) {
      panel.querySelector('[data-close-data]')?.addEventListener('click', closeModal);
      panel.querySelector('[data-goto-games]')?.addEventListener('click', closeModal);

      panel.querySelector('[data-export-json]')?.addEventListener('click', () => {
        const json = getExportJson();
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `crafttree-${ctx.gameId}-${ctx.version}-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast('Workspace JSON backup exported.', 'success');
      });

      panel.querySelector('[data-import-file]')?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const text = await file.text();
          const result = await importJson(text);
          closeModal();
          showToast(
            `Imported ${result.items.length} items, ${result.recipes.length} recipes, ${result.projects.length} projects.`,
            'success',
          );
        } catch (err) {
          showToast(err.message || 'Import failed.', 'error');
        }
      });

      panel.querySelector('[data-reset-ctx]')?.addEventListener('click', () => {
        confirmDialog({
          title: `Reset ${ctx.shortName} ${ctx.version}?`,
          message: 'This restores official starter inventory and projects for this game context. Other games remain untouched.',
          confirmLabel: 'Reset Context',
          danger: true,
          onConfirm: async () => {
            await resetCurrentGameContext();
            closeModal();
            showToast(`Restored official defaults for ${ctx.shortName}.`, 'info');
          },
        });
      });
    },
  });
}
