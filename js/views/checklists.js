/**
 * Schlafhygiene-Checklisten (Morgen & Abend)
 * Tägliches Abhaken mit automatischem Reset am nächsten Tag.
 * Einträge sind in den Einstellungen vollständig anpassbar.
 */

import { ensureTodayChecklist, saveState, escapeHtml } from '../storage.js';

export function renderChecklists(container, { state, param, navigate }) {
  ensureTodayChecklist(state);
  let activeTab = param === 'evening' ? 'evening' : 'morning';
  if (!param) {
    const hour = new Date().getHours();
    activeTab = hour >= 16 || hour < 4 ? 'evening' : 'morning';
  }

  function render() {
    const items = state.checklists[activeTab].filter((i) => i.enabled);
    const checkedIds = new Set(state.checklistChecks[activeTab]);
    const doneCount = items.filter((i) => checkedIds.has(i.id)).length;
    const pct = items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;
    const isEvening = activeTab === 'evening';

    container.innerHTML = `
      <header class="page-header">
        <div class="page-eyebrow">Schlafhygiene &amp; Routinen</div>
        <h1 class="page-title">${isEvening ? 'Abend-Checkliste' : 'Morgen-Checkliste'}</h1>
        <p class="page-subtitle">Setzt sich morgen automatisch zurück. Kein Zwang – ein ruhiger Anker für deinen Rhythmus.</p>
      </header>

      <div class="row-between mb-3" style="flex-wrap: wrap;">
        <div class="pill-group" role="tablist" aria-label="Checkliste wählen">
          <button
            type="button"
            role="tab"
            aria-selected="${activeTab === 'morning'}"
            class="pill-btn ${activeTab === 'morning' ? 'active' : ''}"
            data-tab="morning"
            data-tone="sage"
          >
            Morgen
          </button>
          <button
            type="button"
            role="tab"
            aria-selected="${activeTab === 'evening'}"
            class="pill-btn ${activeTab === 'evening' ? 'active' : ''}"
            data-tab="evening"
            data-tone="lavender"
          >
            Abend
          </button>
        </div>

        <button type="button" class="btn btn-ghost btn-sm" id="edit-checklists-btn">
          In Einstellungen anpassen
        </button>
      </div>

      <section class="card" aria-label="${isEvening ? 'Abend-Schlafhygiene' : 'Morgen-Routine'}">
        <div class="checklist-progress">
          <div class="progress-bar" aria-hidden="true">
            <div class="progress-fill ${isEvening ? 'lavender' : ''}" style="width: ${pct}%"></div>
          </div>
          <span class="progress-label">${doneCount} / ${items.length}</span>
        </div>

        ${
          items.length === 0
            ? `<div class="empty-state">
                <strong>Keine aktiven Punkte</strong>
                Aktiviere oder ergänze Einträge in den Einstellungen.
              </div>`
            : items
                .map((item) => {
                  const isChecked = checkedIds.has(item.id);
                  return `
                    <button
                      type="button"
                      class="check-row ${isChecked ? 'checked' : ''}"
                      data-item-id="${escapeHtml(item.id)}"
                      role="checkbox"
                      aria-checked="${isChecked}"
                    >
                      <span class="check-box" aria-hidden="true">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                          <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                      </span>
                      <span class="check-text">${escapeHtml(item.label)}</span>
                    </button>
                  `;
                })
                .join('')
        }

        ${
          doneCount === items.length && items.length > 0
            ? `<p class="text-sm text-secondary mt-3" style="margin-bottom:0; text-align:center;">
                Alles für ${isEvening ? 'heute Abend' : 'heute Morgen'} erledigt. Ruhig weitergehen.
              </p>`
            : ''
        }
      </section>
    `;

    container.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        render();
      });
    });

    container.querySelectorAll('[data-item-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ensureTodayChecklist(state);
        const id = btn.dataset.itemId;
        const list = state.checklistChecks[activeTab];
        const idx = list.indexOf(id);
        if (idx >= 0) {
          list.splice(idx, 1);
        } else {
          list.push(id);
        }
        saveState(state);
        render();
      });
    });

    container.querySelector('#edit-checklists-btn')?.addEventListener('click', () => {
      navigate('settings');
    });
  }

  render();
}
