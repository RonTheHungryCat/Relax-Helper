/**
 * Relax-Helper — Main App Entry & Hash Router
 */

import { loadState, saveState, ensureTodayChecklist, formatDateShort, getTodayKey } from './storage.js';
import { renderToday } from './views/today.js';
import { renderReflection } from './views/reflection.js';
import { renderBreathing } from './views/breathing.js';
import { renderMeditation } from './views/meditation.js';
import { renderChecklists } from './views/checklists.js';
import { renderBrainDump } from './views/braindump.js';
import { renderSettings } from './views/settings.js';

const ROUTES = {
  today: renderToday,
  reflection: renderReflection,
  breathing: renderBreathing,
  meditation: renderMeditation,
  checklists: renderChecklists,
  braindump: renderBrainDump,
  settings: renderSettings,
};

let state = loadState();
let currentCleanup = null;
let currentRoute = 'today';
let currentParam = null;

const viewContainer = document.getElementById('view-container');
const toastContainer = document.getElementById('toast-container');
const topbarDate = document.getElementById('topbar-date');
const themeToggle = document.getElementById('theme-toggle');
const metaThemeColor = document.getElementById('meta-theme-color');
const THEME_KEY = 'relax_helper_theme';

function applyTheme(theme) {
  const safeTheme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', safeTheme);
  if (metaThemeColor) {
    metaThemeColor.setAttribute('content', safeTheme === 'light' ? '#F4F0E0' : '#000000');
  }
  if (themeToggle) {
    themeToggle.setAttribute(
      'aria-label',
      safeTheme === 'light' ? 'Zu Dark Mode wechseln' : 'Zu Light Mode wechseln'
    );
  }
}

function initTheme() {
  let saved = 'dark';
  try {
    saved = localStorage.getItem(THEME_KEY) || 'dark';
  } catch {
    // ignore storage errors
  }
  applyTheme(saved);
  themeToggle?.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    const next = current === 'light' ? 'dark' : 'light';
    applyTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // ignore storage errors
    }
    showToast(next === 'light' ? 'Light Mode aktiv' : 'Dark Mode aktiv');
  });
}

function updateTopbarDate() {
  if (topbarDate) {
    topbarDate.textContent = formatDateShort(getTodayKey());
  }
}

function showToast(message) {
  if (!toastContainer) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.textContent = message;
  toastContainer.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 240ms ease';
    setTimeout(() => el.remove(), 260);
  }, 2400);
}

function registerCleanup(fn) {
  currentCleanup = fn;
}

function replaceState(newState) {
  state = newState;
  saveState(state);
}

function updateActiveNav(route) {
  document.querySelectorAll('[data-route]').forEach((el) => {
    const isActive = el.dataset.route === route;
    el.classList.toggle('active', isActive);
    if (isActive) {
      el.setAttribute('aria-current', 'page');
    } else {
      el.removeAttribute('aria-current');
    }
  });
}

function navigate(route, param = null) {
  const safeRoute = ROUTES[route] ? route : 'today';
  const hash = param ? `#${safeRoute}/${param}` : `#${safeRoute}`;
  if (window.location.hash !== hash) {
    window.location.hash = hash;
  } else {
    renderCurrent(safeRoute, param);
  }
}

function parseHash() {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (!raw) return { route: 'today', param: null };
  const [route, param] = raw.split('/');
  return {
    route: ROUTES[route] ? route : 'today',
    param: param || null,
  };
}

function renderCurrent(route, param = null) {
  if (typeof currentCleanup === 'function') {
    try {
      currentCleanup();
    } catch {
      // ignore cleanup errors
    }
    currentCleanup = null;
  }

  ensureTodayChecklist(state);
  currentRoute = route;
  currentParam = param;
  updateActiveNav(route);
  updateTopbarDate();

  viewContainer.innerHTML = '';
  // Retrigger gentle fade animation on route change
  viewContainer.style.animation = 'none';
  void viewContainer.offsetHeight;
  viewContainer.style.animation = '';

  const renderer = ROUTES[route] || ROUTES.today;
  renderer(viewContainer, {
    state,
    param,
    navigate,
    replaceState,
    showToast,
    registerCleanup,
  });

  window.scrollTo({ top: 0, behavior: 'auto' });
}

function bindGlobalNavigation() {
  document.querySelectorAll('[data-route]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      navigate(el.dataset.route);
    });
  });

  window.addEventListener('hashchange', () => {
    const { route, param } = parseHash();
    renderCurrent(route, param);
  });

  // Reset checklist automatically if the tab stays open past midnight
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      const changed = ensureTodayChecklist(state);
      if (changed) {
        saveState(state);
        renderCurrent(currentRoute, currentParam);
      }
    }
  });
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return;
  }
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('Service Worker Registrierung fehlgeschlagen:', err);
    });
  });
}

// Init
initTheme();
bindGlobalNavigation();
const initial = parseHash();
renderCurrent(initial.route, initial.param);
registerServiceWorker();
