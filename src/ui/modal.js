import { escapeHtml } from '../engine/validator.js';
import { icon } from './icons.js';

let activeKeyHandler = null;

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
  if (activeKeyHandler) {
    document.removeEventListener('keydown', activeKeyHandler);
    activeKeyHandler = null;
  }
}

export function openModal({ title, bodyHtml, footerHtml = '', wide = false, onMount = null }) {
  closeModal();
  const root = document.getElementById('modal-root');
  if (!root) return;

  root.innerHTML = `
    <div class="modal-overlay" data-modal-backdrop>
      <div class="modal-panel ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
        <div class="modal-header">
          <h3>${escapeHtml(title)}</h3>
          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-modal-close aria-label="Close dialog">
            ${icon('close', 'icon')}
          </button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
      </div>
    </div>
  `;

  const overlay = root.querySelector('[data-modal-backdrop]');
  const closeBtn = root.querySelector('[data-modal-close]');

  overlay?.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });
  closeBtn?.addEventListener('click', closeModal);

  activeKeyHandler = (e) => {
    if (e.key === 'Escape') closeModal();
  };
  document.addEventListener('keydown', activeKeyHandler);

  if (typeof onMount === 'function') {
    onMount(root.querySelector('.modal-panel'));
  }

  const firstInput = root.querySelector('input, select, textarea, button:not([data-modal-close])');
  firstInput?.focus?.();
}

export function confirmDialog({ title, message, confirmLabel = 'Confirm', danger = false, onConfirm }) {
  openModal({
    title,
    bodyHtml: `<p class="secondary">${escapeHtml(message)}</p>`,
    footerHtml: `
      <button type="button" class="btn" data-confirm-cancel>Cancel</button>
      <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-confirm-ok>${escapeHtml(confirmLabel)}</button>
    `,
    onMount(panel) {
      panel.querySelector('[data-confirm-cancel]')?.addEventListener('click', closeModal);
      panel.querySelector('[data-confirm-ok]')?.addEventListener('click', async () => {
        closeModal();
        await onConfirm();
      });
    },
  });
}
