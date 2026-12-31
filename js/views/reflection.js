/**
 * Feste Abend-Reflexion (immer genau 4 Fragen) + schlichtes Archiv.
 */

import {
  REFLECTION_QUESTIONS,
  getTodayKey,
  formatDateLong,
  formatDateShort,
  saveState,
  escapeHtml,
} from '../storage.js';

export function renderReflection(container, { state, showToast }) {
  const todayKey = getTodayKey();
  const current = state.reflections[todayKey] || {
    good: '',
    energy: '',
    letGo: '',
    night: '',
  };

  const archiveDates = Object.keys(state.reflections)
    .filter((dateKey) => dateKey !== todayKey)
    .filter((dateKey) => {
      const entry = state.reflections[dateKey];
      return entry && REFLECTION_QUESTIONS.some((q) => String(entry[q.key] || '').trim().length > 0);
    })
    .sort((a, b) => (a < b ? 1 : -1));

  container.innerHTML = `
    <header class="page-header">
      <div class="page-eyebrow">Abend-Reflexion · ${formatDateLong(todayKey)}</div>
      <h1 class="page-title">Vier ruhige Fragen für heute</h1>
      <p class="page-subtitle">Immer gleich, ganz ohne Perfektionsdruck. Ein paar Stichworte genügen völlig.</p>
    </header>

    <form id="reflection-form" class="card" aria-label="Abend-Reflexion für heute">
      ${REFLECTION_QUESTIONS.map(
        (q, idx) => `
          <div class="reflection-field">
            <label for="ref-${q.key}">
              <span class="reflection-num">0${idx + 1}</span>${q.text}
            </label>
            <textarea
              id="ref-${q.key}"
              name="${q.key}"
              rows="2"
              placeholder="Schreibe frei auf, was dir einfällt…"
            >${escapeHtml(current[q.key] || '')}</textarea>
          </div>
        `
      ).join('')}

      <div class="row-between mt-4" style="flex-wrap: wrap;">
        <span id="reflection-status" class="text-sm text-muted">
          ${current.updatedAt ? `Zuletzt lokal gespeichert (${current.updatedAt})` : 'Wird lokal im Browser gespeichert.'}
        </span>
        <button type="submit" class="btn btn-lavender">Speichern</button>
      </div>
    </form>

    <div class="section-heading">
      <span>Verlauf (${archiveDates.length})</span>
    </div>

    <div id="reflection-archive">
      ${
        archiveDates.length === 0
          ? `<div class="card empty-state">
              <strong>Noch keine früheren Einträge</strong>
              Deine gespeicherten Reflexionen erscheinen hier zum ruhigen Nachlesen.
            </div>`
          : archiveDates
              .map((dateKey) => {
                const entry = state.reflections[dateKey];
                const preview =
                  entry.good?.trim() ||
                  entry.energy?.trim() ||
                  entry.letGo?.trim() ||
                  entry.night?.trim() ||
                  '';
                return `
                  <details class="archive-entry">
                    <summary>
                      <span>${formatDateShort(dateKey)}</span>
                      <span class="archive-preview">${escapeHtml(preview)}</span>
                    </summary>
                    <div class="archive-content">
                      ${REFLECTION_QUESTIONS.map((q) => {
                        const val = String(entry[q.key] || '').trim();
                        if (!val) return '';
                        return `
                          <div class="archive-qa">
                            <div class="archive-q">${q.text}</div>
                            <p class="archive-a">${escapeHtml(val)}</p>
                          </div>
                        `;
                      }).join('')}
                    </div>
                  </details>
                `;
              })
              .join('')
      }
    </div>
  `;

  const form = container.querySelector('#reflection-form');
  const statusEl = container.querySelector('#reflection-status');
  let saveTimer = null;

  function persist(silent = false) {
    const data = {};
    let hasContent = false;
    for (const q of REFLECTION_QUESTIONS) {
      const value = form.elements[q.key].value.trim();
      data[q.key] = value;
      if (value) hasContent = true;
    }

    const nowTime = new Intl.DateTimeFormat('de-DE', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());

    if (hasContent) {
      state.reflections[todayKey] = {
        ...data,
        updatedAt: nowTime,
      };
    } else {
      delete state.reflections[todayKey];
    }

    saveState(state);
    statusEl.textContent = hasContent
      ? `Lokal gespeichert um ${nowTime} Uhr.`
      : 'Noch nichts eingetragen.';
    if (!silent) {
      showToast('Reflexion gespeichert');
    }
  }

  form.querySelectorAll('textarea').forEach((ta) => {
    ta.addEventListener('input', () => {
      statusEl.textContent = 'Wird gespeichert…';
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => persist(true), 450);
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(saveTimer);
    persist(false);
  });
}
