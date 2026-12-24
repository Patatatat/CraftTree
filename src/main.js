import {
  initStore,
  subscribe,
  getState,
  setRoute,
  toggleTheme,
  setGlobalSearch,
  setGameVersion,
  toggleGameMod,
} from './state/store.js';
import { renderAppShell } from './ui/layout.js';
import { renderGamesView } from './ui/gamesView.js';
import { renderDashboardView } from './ui/dashboardView.js';
import { renderTreeView } from './ui/treeView.js';
import { renderRecipesView, openRecipeModal } from './ui/recipesView.js';
import { renderResourcesView } from './ui/resourcesView.js';
import { renderProjectsView, openProjectModal } from './ui/projectsView.js';
import { openDataManagementModal } from './ui/dataMenu.js';
import { closeModal } from './ui/modal.js';
import { showToast } from './ui/toast.js';

const appRoot = document.getElementById('app');

function parseRouteFromHash() {
  const raw = (globalThis.location.hash || '#/dashboard').replace(/^#\/?/, '').split('?')[0];
  if (['games', 'dashboard', 'tree', 'recipes', 'resources', 'projects'].includes(raw)) {
    return raw;
  }
  return 'dashboard';
}

function renderActiveView(state) {
  const container = document.getElementById('view-container');
  if (!container) return;

  const callbacks = {
    onOpenNewRecipe: () => openRecipeModal(null),
    onOpenEditRecipe: (recipe) => openRecipeModal(recipe),
    onOpenNewProject: () => {
      if (state.items.length === 0) {
        showToast('Add a resource in the Resources tab first.', 'info');
        globalThis.location.hash = '#/resources';
        return;
      }
      openProjectModal(null);
    },
  };

  if (state.route === 'games') {
    renderGamesView(container, state);
  } else if (state.route === 'tree') {
    renderTreeView(container, state, callbacks);
  } else if (state.route === 'recipes') {
    renderRecipesView(container, state);
  } else if (state.route === 'resources') {
    renderResourcesView(container, state);
  } else if (state.route === 'projects') {
    renderProjectsView(container, state);
  } else {
    renderDashboardView(container, state, callbacks);
  }
}

function render(state) {
  if (!appRoot || !state.ready) return;
  const activeSearch = document.activeElement?.id === 'global-search-input';
  const cursorPos = activeSearch ? document.activeElement.selectionStart : null;
  const drawerOpen = appRoot.classList.contains('drawer-open');

  appRoot.innerHTML = renderAppShell(state);
  if (drawerOpen) appRoot.classList.add('drawer-open');

  appRoot.querySelector('[data-action="toggle-drawer"]')?.addEventListener('click', () => {
    appRoot.classList.toggle('drawer-open');
  });
  appRoot.querySelector('[data-action="close-drawer"]')?.addEventListener('click', () => {
    appRoot.classList.remove('drawer-open');
  });
  appRoot.querySelectorAll('[data-nav]').forEach((link) => {
    link.addEventListener('click', () => {
      appRoot.classList.remove('drawer-open');
    });
  });
  appRoot.querySelector('[data-action="toggle-theme"]')?.addEventListener('click', () => {
    toggleTheme();
  });
  appRoot.querySelector('[data-action="open-data-menu"]')?.addEventListener('click', () => {
    appRoot.classList.remove('drawer-open');
    openDataManagementModal();
  });
  appRoot.querySelector('[data-action="new-recipe"]')?.addEventListener('click', () => {
    openRecipeModal(null);
  });

  appRoot.querySelector('#sidebar-version-select')?.addEventListener('change', async (e) => {
    await setGameVersion(e.target.value);
    showToast(`Switched to version ${e.target.value}.`, 'info');
  });

  appRoot.querySelectorAll('[data-toggle-mod]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const modId = btn.getAttribute('data-toggle-mod');
      await toggleGameMod(modId);
      const on = getState().gameContext.enabledModIds.includes(modId);
      showToast(`${on ? 'Enabled' : 'Disabled'} ${modId} mod.`, 'info');
    });
  });

  const searchInput = appRoot.querySelector('#global-search-input');
  searchInput?.addEventListener('input', (e) => {
    const val = e.target.value;
    setGlobalSearch(val);
    const currentRoute = getState().route;
    if (val.trim() && currentRoute !== 'recipes' && currentRoute !== 'resources') {
      globalThis.location.hash = '#/recipes';
    }
  });

  if (activeSearch && searchInput) {
    searchInput.focus();
    if (typeof cursorPos === 'number') {
      searchInput.setSelectionRange(cursorPos, cursorPos);
    }
  }

  renderActiveView(state);
}

async function bootstrap() {
  subscribe(render);

  globalThis.addEventListener('hashchange', () => {
    setRoute(parseRouteFromHash());
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      document.getElementById('global-search-input')?.focus();
    } else if (e.key === 'Escape') {
      appRoot?.classList.remove('drawer-open');
      closeModal();
    }
  });

  try {
    setRoute(parseRouteFromHash());
    await initStore();
  } catch (err) {
    console.error('CraftTree startup error:', err);
    if (appRoot) {
      appRoot.innerHTML = `
        <div class="boot-screen">
          <h2>Unable to initialize CraftTree</h2>
          <p class="secondary">Please check browser storage permissions and refresh the page.</p>
          <button type="button" class="btn btn-primary" id="retry-boot">Reload</button>
        </div>
      `;
      appRoot.querySelector('#retry-boot')?.addEventListener('click', () => {
        globalThis.location.reload();
      });
    }
  }
}

bootstrap();
