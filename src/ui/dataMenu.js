import { escapeHtml } from '../engine/validator.js';
import { PRESET_CATALOG } from '../data/seedData.js';
import {
  getExportJson,
  importJson,
  loadPreset,
  resetBlankWorkspace,
} from '../state/store.js';
import { openModal, closeModal, confirmDialog } from './modal.js';
import { showToast } from './toast.js';
import { icon } from './icons.js';

export function openDataManagementModal() {
  const presetCards = PRESET_CATALOG.map(
    (preset) => `
    <div class="list-row">
      <div>
        <div style="font-weight:600">${escapeHtml(preset.name)}</div>
        <div class="muted" style="font-size:12px">${escapeHtml(preset.description)}</div>
      </div>
      <button type="button" class="btn btn-sm" data-load-preset="${escapeHtml(preset.id)}">Load</button>
    </div>
  `,
  ).join('');

  openModal({
    title: 'Workspace Data & Presets',
    wide: true,
    bodyHtml: `
      <div>
        <h4 style="margin-bottom:8px">Backup &amp; Transfer</h4>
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
          All data is stored locally in your browser (IndexedDB). Export JSON anytime to back up or share crafting trees.
        </p>
      </div>
      <div>
        <h4 style="margin-bottom:8px">Starter Presets</h4>
        <div class="list-stack">${presetCards}</div>
      </div>
      <div style="border-top:1px solid var(--border-subtle);padding-top:12px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <div>
          <div style="font-weight:600">Start Blank Workspace</div>
          <div class="muted" style="font-size:12px">Clears all items, recipes, and projects so you can build from scratch.</div>
        </div>
        <button type="button" class="btn btn-danger btn-sm" data-blank-workspace>Clear Workspace</button>
      </div>
    `,
    footerHtml: `<button type="button" class="btn" data-close-data>Done</button>`,
    onMount(panel) {
      panel.querySelector('[data-close-data]')?.addEventListener('click', closeModal);

      panel.querySelector('[data-export-json]')?.addEventListener('click', () => {
        const json = getExportJson();
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `crafttree-backup-${new Date().toISOString().slice(0, 10)}.json`;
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

      panel.querySelectorAll('[data-load-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const presetId = btn.getAttribute('data-load-preset');
          const preset = PRESET_CATALOG.find((p) => p.id === presetId);
          confirmDialog({
            title: `Load "${preset?.name || presetId}"?`,
            message: 'This will replace your current items, recipes, and projects with the selected preset.',
            confirmLabel: 'Load Preset',
            onConfirm: async () => {
              await loadPreset(presetId);
              showToast(`Loaded "${preset?.name || presetId}" preset.`, 'success');
            },
          });
        });
      });

      panel.querySelector('[data-blank-workspace]')?.addEventListener('click', () => {
        confirmDialog({
          title: 'Clear entire workspace?',
          message: 'All items, recipes, and projects stored in this browser will be removed. Export a backup first if needed.',
          confirmLabel: 'Clear Everything',
          danger: true,
          onConfirm: async () => {
            await resetBlankWorkspace();
            showToast('Workspace cleared.', 'info');
          },
        });
      });
    },
  });
}
