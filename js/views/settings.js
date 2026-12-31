/**
 * Einstellungen
 * - Zeitplan & .ics-Export (wiederkehrende VEVENT + VALARM)
 * - Schlafhygiene-Checklisten vollständig anpassen
 * - JSON-Backup Export / Import
 */

import {
  DEFAULT_CHECKLISTS,
  generateId,
  saveState,
  exportStateAsJson,
  importStateFromJson,
  escapeHtml,
} from '../storage.js';
import { downloadIcsFile } from '../ics.js';

export function renderSettings(container, { state, replaceState, showToast }) {
  function render() {
    const s = state.schedule;

    container.innerHTML = `
      <header class="page-header">
        <div class="page-eyebrow">Einstellungen</div>
        <h1 class="page-title">Dein ruhiger Rahmen</h1>
        <p class="page-subtitle">Passe Zeiten, Erinnerungen und Checklisten an – alle Daten bleiben ausschließlich lokal in diesem Browser.</p>
      </header>

      <!-- Zeitplan & .ics-Export -->
      <section class="card" aria-label="Zeitplan und Kalender-Export">
        <h2 style="margin:0 0 12px; font-size:1.05rem;">Zeitplan &amp; Kalender-Export (.ics)</h2>

        <div class="setting-row">
          <div class="setting-label">
            <strong>Morgen-Routine</strong>
            <span>Täglicher Start in den Tag</span>
          </div>
          <input class="setting-control-time" type="time" id="sched-morning" value="${escapeHtml(s.morningTime)}" />
        </div>

        <div class="setting-row">
          <div class="setting-label">
            <strong>Entspannung / Pause</strong>
            <span>Kurze Atempause am Tag (optional)</span>
          </div>
          <div class="row">
            <label class="toggle" aria-label="Pause aktivieren">
              <input type="checkbox" id="sched-pause-enabled" ${s.pauseEnabled ? 'checked' : ''} />
              <span class="toggle-track"></span>
            </label>
            <input class="setting-control-time" type="time" id="sched-pause" value="${escapeHtml(s.pauseTime)}" ${!s.pauseEnabled ? 'disabled' : ''} />
          </div>
        </div>

        <div class="setting-row">
          <div class="setting-label">
            <strong>Abend-Schlafhygiene</strong>
            <span>Zeit zum Dimmen und Herunterfahren</span>
          </div>
          <input class="setting-control-time" type="time" id="sched-evening" value="${escapeHtml(s.eveningRoutineTime)}" />
        </div>

        <div class="setting-row">
          <div class="setting-label">
            <strong>Abend-Reflexion</strong>
            <span>Die 4 festen Fragen zum Abschluss</span>
          </div>
          <input class="setting-control-time" type="time" id="sched-reflection" value="${escapeHtml(s.reflectionTime)}" />
        </div>

        <div class="setting-row">
          <div class="setting-label">
            <strong>Sonntags-Impuls</strong>
            <span>Optionaler wöchentlicher Termin (Sonntag)</span>
          </div>
          <div class="row">
            <label class="toggle" aria-label="Sonntags-Impuls aktivieren">
              <input type="checkbox" id="sched-sunday-enabled" ${s.sundayEnabled ? 'checked' : ''} />
              <span class="toggle-track"></span>
            </label>
            <input class="setting-control-time" type="time" id="sched-sunday" value="${escapeHtml(s.sundayTime)}" ${!s.sundayEnabled ? 'disabled' : ''} />
          </div>
        </div>

        <div class="setting-row">
          <div class="setting-label">
            <strong>Erinnerung im Kalender</strong>
            <span>Minuten vor dem Termin (VALARM)</span>
          </div>
          <select id="sched-alarm" style="width: 132px;">
            <option value="0" ${Number(s.alarmMinutesBefore) === 0 ? 'selected' : ''}>Pünktlich</option>
            <option value="5" ${Number(s.alarmMinutesBefore) === 5 ? 'selected' : ''}>5 Min vorher</option>
            <option value="10" ${Number(s.alarmMinutesBefore) === 10 ? 'selected' : ''}>10 Min vorher</option>
            <option value="15" ${Number(s.alarmMinutesBefore) === 15 ? 'selected' : ''}>15 Min vorher</option>
          </select>
        </div>

        <div class="row-wrap mt-3">
          <button type="button" class="btn btn-primary" id="btn-export-ics">
            .ics-Kalenderdatei exportieren
          </button>
          <span class="text-sm text-muted">Für iOS-, Android- &amp; Desktop-Kalender</span>
        </div>
      </section>

      <!-- Checklisten anpassen -->
      <section class="card mt-3" aria-label="Checklisten anpassen">
        <div class="row-between mb-2" style="flex-wrap: wrap;">
          <h2 style="margin:0; font-size:1.05rem;">Checklisten anpassen</h2>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-reset-checklists">
            Standard wiederherstellen
          </button>
        </div>

        ${renderChecklistEditor('morning', 'Morgen-Routine', state.checklists.morning)}
        <div class="mt-4">
          ${renderChecklistEditor('evening', 'Abend-Schlafhygiene', state.checklists.evening)}
        </div>
      </section>

      <!-- Lokales Backup -->
      <section class="card mt-3" aria-label="Backup und Wiederherstellung">
        <h2 style="margin:0 0 6px; font-size:1.05rem;">Lokales Backup (JSON)</h2>
        <p class="text-sm text-secondary" style="margin:0 0 14px;">
          Sichere Reflexionen, Checklisten, Zeiten und Gedanken-Parkplatz als einfache JSON-Datei oder spiele ein früheres Backup wieder ein.
        </p>

        <div class="row-wrap">
          <button type="button" class="btn" id="btn-export-json">JSON exportieren</button>
          <button type="button" class="btn" id="btn-import-json">JSON importieren</button>
          <input type="file" id="import-file-input" accept="application/json,.json" hidden />
        </div>
      </section>
    `;

    bindEvents();
  }

  function renderChecklistEditor(kind, title, items) {
    return `
      <div>
        <div class="field-label" style="margin-bottom: 8px; color: var(--${kind === 'morning' ? 'sage' : 'lavender'});">
          ${title}
        </div>
        <div>
          ${items
            .map(
              (item) => `
                <div class="edit-item-row" data-kind="${kind}" data-id="${escapeHtml(item.id)}">
                  <label class="toggle" aria-label="Punkt aktivieren">
                    <input type="checkbox" class="item-toggle" ${item.enabled ? 'checked' : ''} />
                    <span class="toggle-track"></span>
                  </label>
                  <input type="text" class="item-label" value="${escapeHtml(item.label)}" aria-label="Eintragstext" />
                  <button type="button" class="btn btn-danger-ghost btn-icon item-delete" aria-label="Eintrag löschen">
                    ×
                  </button>
                </div>
              `
            )
            .join('')}
        </div>
        <form class="row mt-2 add-item-form" data-kind="${kind}">
          <input type="text" placeholder="Neuen Punkt hinzufügen…" aria-label="Neuen Punkt für ${title} hinzufügen" />
          <button type="submit" class="btn btn-sm">Hinzufügen</button>
        </form>
      </div>
    `;
  }

  function bindEvents() {
    const syncSchedule = () => {
      state.schedule.morningTime = container.querySelector('#sched-morning').value || '07:30';
      state.schedule.pauseEnabled = container.querySelector('#sched-pause-enabled').checked;
      state.schedule.pauseTime = container.querySelector('#sched-pause').value || '14:30';
      state.schedule.eveningRoutineTime = container.querySelector('#sched-evening').value || '21:30';
      state.schedule.reflectionTime = container.querySelector('#sched-reflection').value || '22:00';
      state.schedule.sundayEnabled = container.querySelector('#sched-sunday-enabled').checked;
      state.schedule.sundayTime = container.querySelector('#sched-sunday').value || '18:00';
      state.schedule.alarmMinutesBefore = Number(container.querySelector('#sched-alarm').value) || 0;
      container.querySelector('#sched-pause').disabled = !state.schedule.pauseEnabled;
      container.querySelector('#sched-sunday').disabled = !state.schedule.sundayEnabled;
      saveState(state);
    };

    [
      '#sched-morning',
      '#sched-pause-enabled',
      '#sched-pause',
      '#sched-evening',
      '#sched-reflection',
      '#sched-sunday-enabled',
      '#sched-sunday',
      '#sched-alarm',
    ].forEach((sel) => {
      container.querySelector(sel)?.addEventListener('change', () => {
        syncSchedule();
        showToast('Zeitplan gespeichert');
      });
    });

    container.querySelector('#btn-export-ics')?.addEventListener('click', () => {
      syncSchedule();
      downloadIcsFile(state.schedule);
      showToast('.ics-Kalenderdatei erstellt');
    });

    // Checklist editors
    container.querySelectorAll('.edit-item-row').forEach((row) => {
      const kind = row.dataset.kind;
      const id = row.dataset.id;

      row.querySelector('.item-toggle')?.addEventListener('change', (e) => {
        const target = state.checklists[kind].find((i) => i.id === id);
        if (target) {
          target.enabled = e.target.checked;
          saveState(state);
        }
      });

      row.querySelector('.item-label')?.addEventListener('change', (e) => {
        const target = state.checklists[kind].find((i) => i.id === id);
        const val = e.target.value.trim();
        if (target && val) {
          target.label = val;
          saveState(state);
          showToast('Punkt aktualisiert');
        }
      });

      row.querySelector('.item-delete')?.addEventListener('click', () => {
        state.checklists[kind] = state.checklists[kind].filter((i) => i.id !== id);
        state.checklistChecks[kind] = state.checklistChecks[kind].filter((cid) => cid !== id);
        saveState(state);
        showToast('Punkt entfernt');
        render();
      });
    });

    container.querySelectorAll('.add-item-form').forEach((form) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const kind = form.dataset.kind;
        const input = form.querySelector('input');
        const label = input.value.trim();
        if (!label) return;
        state.checklists[kind].push({
          id: generateId(kind === 'morning' ? 'm' : 'e'),
          label,
          enabled: true,
        });
        saveState(state);
        showToast('Punkt hinzugefügt');
        render();
      });
    });

    container.querySelector('#btn-reset-checklists')?.addEventListener('click', () => {
      state.checklists.morning = DEFAULT_CHECKLISTS.morning.map((i) => ({ ...i }));
      state.checklists.evening = DEFAULT_CHECKLISTS.evening.map((i) => ({ ...i }));
      saveState(state);
      showToast('Standard-Checklisten wiederhergestellt');
      render();
    });

    // JSON Backup Export / Import
    container.querySelector('#btn-export-json')?.addEventListener('click', () => {
      exportStateAsJson(state);
      showToast('JSON-Backup heruntergeladen');
    });

    const fileInput = container.querySelector('#import-file-input');
    container.querySelector('#btn-import-json')?.addEventListener('click', () => {
      fileInput?.click();
    });

    fileInput?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const imported = importStateFromJson(text);
        replaceState(imported);
        showToast('Backup erfolgreich eingespielt');
        render();
      } catch (err) {
        showToast(err?.message || 'Backup konnte nicht gelesen werden');
      } finally {
        fileInput.value = '';
      }
    });
  }

  render();
}
