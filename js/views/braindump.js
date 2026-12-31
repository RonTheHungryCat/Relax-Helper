/**
 * Gedanken-Parkplatz („Brain Dump“)
 * Minimalistisches Feld zum Ablegen kreisender Gedanken vor dem Schlafen.
 * Bewusst keine To-Do-Verwaltung (keine Prioritäten, keine Deadlines, keine Kategorien).
 */

import { generateId, formatTimeNow, saveState, escapeHtml } from '../storage.js';

export function renderBrainDump(container, { state, showToast }) {
  function render() {
    const items = state.brainDump;

    container.innerHTML = `
      <header class="page-header">
        <div class="page-eyebrow">Gedanken-Parkplatz</div>
        <h1 class="page-title">Kurz aus dem Kopf legen</h1>
        <p class="page-subtitle">Kein To-Do-Tool, keine Prioritäten, keine Fristen. Schreib einfach nieder, was noch kreist – und lass es ruhen.</p>
      </header>

      <form id="dump-form" class="card" aria-label="Gedanken ablegen">
        <label for="dump-input">Was schwirrt dir gerade im Kopf herum?</label>
        <textarea
          id="dump-input"
          rows="2"
          placeholder="z. B. ein Gedanke, eine Frage oder etwas, das du erst morgen wieder betrachten willst…"
        ></textarea>
        <div class="row-between mt-3" style="flex-wrap: wrap;">
          <span class="text-sm text-muted">Bleibt nur lokal auf diesem Gerät.</span>
          <button type="submit" class="btn btn-amber">Ablegen</button>
        </div>
      </form>

      <div class="section-heading">
        <span>Geparkte Gedanken (${items.length})</span>
        ${
          items.length > 0
            ? `<button type="button" class="btn btn-danger-ghost btn-sm" id="dump-clear-all">Alle loslassen</button>`
            : ''
        }
      </div>

      <div id="dump-list">
        ${
          items.length === 0
            ? `<div class="card empty-state">
                <strong>Hier ist gerade Ruhe</strong>
                Alles, was du loslässt, verschwindet einfach ohne offene Liste.
              </div>`
            : items
                .map(
                  (item) => `
                    <article class="dump-item" data-dump-id="${escapeHtml(item.id)}">
                      <div style="flex: 1; min-width: 0;">
                        <p class="dump-text">${escapeHtml(item.text)}</p>
                        <div class="dump-time">${escapeHtml(item.createdLabel || '')}</div>
                      </div>
                      <button
                        type="button"
                        class="btn btn-ghost btn-sm"
                        data-release-id="${escapeHtml(item.id)}"
                        aria-label="Gedanken loslassen"
                      >
                        Loslassen
                      </button>
                    </article>
                  `
                )
                .join('')
        }
      </div>
    `;

    const form = container.querySelector('#dump-form');
    const input = container.querySelector('#dump-input');

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) {
        input.focus();
        return;
      }
      state.brainDump.unshift({
        id: generateId('dump'),
        text,
        createdLabel: `Abgelegt um ${formatTimeNow()} Uhr`,
      });
      saveState(state);
      showToast('Gedanke abgelegt');
      render();
      container.querySelector('#dump-input')?.focus();
    });

    input.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        form.requestSubmit();
      }
    });

    container.querySelectorAll('[data-release-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.releaseId;
        const card = container.querySelector(`[data-dump-id="${id}"]`);
        if (card) card.classList.add('releasing');
        setTimeout(() => {
          state.brainDump = state.brainDump.filter((i) => i.id !== id);
          saveState(state);
          render();
        }, 200);
      });
    });

    container.querySelector('#dump-clear-all')?.addEventListener('click', () => {
      state.brainDump = [];
      saveState(state);
      showToast('Alle Gedanken losgelassen');
      render();
    });
  }

  render();
}
