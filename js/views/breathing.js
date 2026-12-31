/**
 * Geführte Atemübungen
 * Muster: 4-7-8 (Einschlafen), Box-Breathing 4-4-4-4 (Ruhe/Fokus), Kohärenz 5-5 (Ausgleich)
 */

import { saveState } from '../storage.js';

const PATTERNS = [
  {
    id: '478',
    name: '4-7-8 Atmung',
    cadence: '4 · 7 · 8 s',
    desc: 'Besonders ruhig zum Einschlafen',
    tone: 'lavender',
    phases: [
      { key: 'inhale', label: 'Einatmen', seconds: 4 },
      { key: 'hold', label: 'Halten', seconds: 7 },
      { key: 'exhale', label: 'Ausatmen', seconds: 8 },
    ],
  },
  {
    id: 'box',
    name: 'Box-Breathing',
    cadence: '4 · 4 · 4 · 4 s',
    desc: 'Für Ruhe, Klarheit und Fokus',
    tone: 'sage',
    phases: [
      { key: 'inhale', label: 'Einatmen', seconds: 4 },
      { key: 'hold', label: 'Halten', seconds: 4 },
      { key: 'exhale', label: 'Ausatmen', seconds: 4 },
      { key: 'rest', label: 'Pause', seconds: 4 },
    ],
  },
  {
    id: 'coherence',
    name: 'Kohärenz-Atmung',
    cadence: '5 · 5 s',
    desc: 'Gleichmäßiger Ausgleich zwischendurch',
    tone: 'sage',
    phases: [
      { key: 'inhale', label: 'Einatmen', seconds: 5 },
      { key: 'exhale', label: 'Ausatmen', seconds: 5 },
    ],
  },
];

const ROUND_OPTIONS = [4, 6, 8, 12];

export function renderBreathing(container, { state, registerCleanup }) {
  let selectedId = state.preferences.lastBreathPattern || '478';
  if (!PATTERNS.some((p) => p.id === selectedId)) selectedId = '478';
  let totalRounds = 6;
  let running = false;
  let paused = false;
  let currentRound = 1;
  let phaseIndex = 0;
  let secondsLeft = 0;
  let timerId = null;

  function getPattern() {
    return PATTERNS.find((p) => p.id === selectedId) || PATTERNS[0];
  }

  function stopTimer() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function formatDuration(pattern, rounds) {
    const cycleSec = pattern.phases.reduce((sum, p) => sum + p.seconds, 0);
    const totalSec = cycleSec * rounds;
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return min > 0 ? `ca. ${min} Min ${sec ? sec + ' s' : ''}`.trim() : `ca. ${sec} s`;
  }

  function render() {
    const pattern = getPattern();
    container.innerHTML = `
      <header class="page-header">
        <div class="page-eyebrow">Geführte Atmung</div>
        <h1 class="page-title">Ruhig atmen</h1>
        <p class="page-subtitle">Wähle ein Muster und folge dem Kreis in deinem Tempo – sanft und ohne Leistungsdruck.</p>
      </header>

      <div class="breath-pattern-grid" role="group" aria-label="Atemmuster wählen">
        ${PATTERNS.map(
          (p) => `
            <button type="button" class="pattern-card ${p.id === selectedId ? 'active' : ''}" data-pattern="${p.id}" data-tone="${p.tone}">
              <div class="pattern-title">${p.name}</div>
              <div class="pattern-cadence">${p.cadence}</div>
              <div class="pattern-desc">${p.desc}</div>
            </button>
          `
        ).join('')}
      </div>

      <section class="card breathing-stage" aria-live="polite">
        <div class="row-wrap" style="justify-content: center; margin-bottom: 10px;">
          <span class="text-sm text-muted">Runden:</span>
          <div class="pill-group" role="group" aria-label="Rundenzahl">
            ${ROUND_OPTIONS.map(
              (r) => `
                <button type="button" class="pill-btn ${totalRounds === r ? 'active' : ''}" data-rounds="${r}" data-tone="${pattern.tone}">
                  ${r}
                </button>
              `
            ).join('')}
          </div>
        </div>

        <div class="breath-orb-wrap">
          <div class="breath-ring-outer" aria-hidden="true"></div>
          <div class="breath-orb" id="breath-orb" data-pattern="${pattern.id}" data-phase="idle">
            <span class="breath-phase-label" id="breath-phase-label">Bereit</span>
            <span class="breath-count" id="breath-count">—</span>
          </div>
        </div>

        <div class="breath-meta" id="breath-meta">
          ${pattern.name} · ${totalRounds} Runden (${formatDuration(pattern, totalRounds)})
        </div>

        <div class="row-wrap" style="justify-content: center;">
          <button type="button" class="btn ${pattern.tone === 'lavender' ? 'btn-lavender' : 'btn-primary'}" id="breath-start">
            Starten
          </button>
          <button type="button" class="btn btn-ghost" id="breath-reset" hidden>
            Zurücksetzen
          </button>
        </div>
      </section>
    `;

    bindEvents();
    updateVisuals();
  }

  function updateVisuals() {
    const orb = container.querySelector('#breath-orb');
    const phaseLabel = container.querySelector('#breath-phase-label');
    const countEl = container.querySelector('#breath-count');
    const metaEl = container.querySelector('#breath-meta');
    const startBtn = container.querySelector('#breath-start');
    const resetBtn = container.querySelector('#breath-reset');
    if (!orb || !phaseLabel || !countEl || !metaEl || !startBtn || !resetBtn) return;

    const pattern = getPattern();

    if (!running && !paused) {
      orb.style.transitionDuration = '500ms';
      orb.dataset.phase = 'exhale';
      phaseLabel.textContent = 'Bereit';
      countEl.textContent = '—';
      metaEl.textContent = `${pattern.name} · ${totalRounds} Runden (${formatDuration(pattern, totalRounds)})`;
      startBtn.textContent = 'Starten';
      resetBtn.hidden = true;
      return;
    }

    const phase = pattern.phases[phaseIndex];
    orb.dataset.phase = phase.key;
    phaseLabel.textContent = paused ? 'Pausiert' : phase.label;
    countEl.textContent = `${secondsLeft}`;
    metaEl.textContent = `Runde ${currentRound} von ${totalRounds} · ${pattern.name}`;
    startBtn.textContent = paused ? 'Fortsetzen' : 'Pause';
    resetBtn.hidden = false;
  }

  function beginPhase() {
    const orb = container.querySelector('#breath-orb');
    const pattern = getPattern();
    const phase = pattern.phases[phaseIndex];
    secondsLeft = phase.seconds;
    if (orb) {
      orb.style.transitionDuration = `${phase.seconds}s`;
    }
    updateVisuals();
  }

  function tick() {
    if (!running || paused) return;
    secondsLeft -= 1;
    if (secondsLeft > 0) {
      const countEl = container.querySelector('#breath-count');
      if (countEl) countEl.textContent = `${secondsLeft}`;
      return;
    }

    const pattern = getPattern();
    phaseIndex += 1;
    if (phaseIndex >= pattern.phases.length) {
      phaseIndex = 0;
      currentRound += 1;
      if (currentRound > totalRounds) {
        stopTimer();
        running = false;
        paused = false;
        const orb = container.querySelector('#breath-orb');
        const phaseLabel = container.querySelector('#breath-phase-label');
        const countEl = container.querySelector('#breath-count');
        const metaEl = container.querySelector('#breath-meta');
        const startBtn = container.querySelector('#breath-start');
        const resetBtn = container.querySelector('#breath-reset');
        if (orb) {
          orb.style.transitionDuration = '900ms';
          orb.dataset.phase = 'rest';
        }
        if (phaseLabel) phaseLabel.textContent = 'Fertig';
        if (countEl) countEl.textContent = '✓';
        if (metaEl) metaEl.textContent = `${totalRounds} Runden ${pattern.name} abgeschlossen.`;
        if (startBtn) startBtn.textContent = 'Nochmal';
        if (resetBtn) resetBtn.hidden = false;
        return;
      }
    }
    beginPhase();
  }

  function startOrToggle() {
    if (!running) {
      running = true;
      paused = false;
      currentRound = 1;
      phaseIndex = 0;
      beginPhase();
      stopTimer();
      timerId = setInterval(tick, 1000);
      return;
    }

    paused = !paused;
    updateVisuals();
  }

  function reset() {
    stopTimer();
    running = false;
    paused = false;
    currentRound = 1;
    phaseIndex = 0;
    updateVisuals();
  }

  function bindEvents() {
    container.querySelectorAll('[data-pattern]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.pattern === selectedId) return;
        stopTimer();
        running = false;
        paused = false;
        selectedId = btn.dataset.pattern;
        state.preferences.lastBreathPattern = selectedId;
        saveState(state);
        render();
      });
    });

    container.querySelectorAll('[data-rounds]').forEach((btn) => {
      btn.addEventListener('click', () => {
        totalRounds = Number(btn.dataset.rounds);
        stopTimer();
        running = false;
        paused = false;
        render();
      });
    });

    container.querySelector('#breath-start')?.addEventListener('click', startOrToggle);
    container.querySelector('#breath-reset')?.addEventListener('click', reset);
  }

  render();
  registerCleanup(() => {
    stopTimer();
  });
}
