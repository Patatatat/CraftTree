import { escapeHtml } from '../engine/validator.js';
import { icon } from './icons.js';

export function showToast(message, type = 'info', durationMs = 3400) {
  const root = document.getElementById('toast-root');
  if (!root) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.setAttribute('role', 'status');

  const iconName = type === 'success' ? 'check' : type === 'error' ? 'alert' : 'spark';
  toast.innerHTML = `${icon(iconName, 'icon icon-sm')}<span>${escapeHtml(message)}</span>`;
  root.appendChild(toast);

  globalThis.setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(6px)';
    toast.style.transition = 'opacity 180ms ease, transform 180ms ease';
    globalThis.setTimeout(() => toast.remove(), 200);
  }, durationMs);
}
