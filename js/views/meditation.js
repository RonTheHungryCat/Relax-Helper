/**
 * Meditation Timer
 * 3, 5, 10 und 15 Minuten, Web-Audio-Gong zu Beginn und Ende,
 * Stummschalt-Option und optionale kurze Text-Anleitungen.
 */

import { saveState } from '../storage.js';
import {
  playGong,
  previewSingingBowls,
  startSingingBowls,
  stopSingingBowls,
  unlockAudio,
} from '../audio.js';

const DURATIONS = [3, 5, 10, 15];
const RING_RADIUS = 98;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const GUIDES = [
  {
    title: 'Atem-Fokus (einfach & erdend)',
    body: 'Setze dich bequem hin oder lege dich ab. Nimm einfach wahr, wie der Atem von selbst ein- und ausströmt – an der Nase, in der Brust oder im Bauch. Wenn Gedanken auftauchen, bemerke sie kurz und kehre sanft zum nächsten Ausatmen zurück.',
  },
  {
    title: 'Body-Scan vor dem Schlafen',
    body: 'Wandere in Gedanken langsam durch deinen Körper: Füße, Waden, Knie, Hüfte, Bauch, Schultern, Kiefer und Stirn. Mit jedem Ausatmen darf der jeweilige Bereich ein kleines Stück schwerer in die Unterlage sinken.',
  },
  {
    title: 'Gedanken ziehen lassen',
    body: 'Stell dir deine Gedanken wie ruhige Wolken am Nachthimmel oder Blätter auf einem Bach vor. Du musst sie nicht lösen, bewerten oder festhalten. Lass sie einfach vorbeiziehen und ruhe im Moment dazwischen.',
  },
];

function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function renderMeditation(container, { state, registerCleanup, showToast }) {
  let selectedMin = DURATIONS.includes(state.preferences.lastMeditationMinutes)
    ? state.preferences.lastMeditationMinutes
    : 5;
  let totalSec = selectedMin * 60;
  let remainingSec = totalSec;
  let status = 'idle'; // 'idle' | 'running' | 'paused' | 'done'
  let timerId = null;

  function stopTimer() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function updateDisplay() {
    const digits = container.querySelector('#timer-digits');
    const stateLabel = container.querySelector('#timer-state');
    const progress = container.querySelector('#timer-progress');
    const mainBtn = container.querySelector('#med-main-btn');
    const cancelBtn = container.querySelector('#med-cancel-btn');
    if (!digits || !stateLabel || !progress || !mainBtn || !cancelBtn) return;

    digits.textContent = formatClock(remainingSec);
    const ratio = totalSec > 0 ? remainingSec / totalSec : 0;
    progress.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - ratio));

    if (status === 'idle') {
      stateLabel.textContent = 'Bereit';
      mainBtn.textContent = 'Starten';
      cancelBtn.hidden = true;
    } else if (status === 'running') {
      stateLabel.textContent = 'In Stille';
      mainBtn.textContent = 'Pause';
      cancelBtn.hidden = false;
    } else if (status === 'paused') {
      stateLabel.textContent = 'Pausiert';
      mainBtn.textContent = 'Fortsetzen';
      cancelBtn.hidden = false;
    } else {
      stateLabel.textContent = 'Beendet';
      mainBtn.textContent = 'Neu starten';
      cancelBtn.hidden = true;
    }
  }

  function render() {
    const muted = Boolean(state.preferences.meditationMuted);
    const bowlsEnabled = state.preferences.meditationBowlsEnabled !== false;
    container.innerHTML = `
      <header class="page-header">
        <div class="page-eyebrow">Meditation</div>
        <h1 class="page-title">Ein paar Minuten Stille</h1>
        <p class="page-subtitle">Sanfter Gong und optionale tibetische Klangschalen – lokal synthetisiert, komplett offline.</p>
      </header>

      <section class="card timer-stage" aria-live="polite">
        <div class="pill-group" role="group" aria-label="Dauer wählen">
          ${DURATIONS.map(
            (min) => `
              <button type="button" class="pill-btn ${selectedMin === min ? 'active' : ''}" data-min="${min}" data-tone="lavender">
                ${min} Min
              </button>
            `
          ).join('')}
        </div>

        <div class="timer-ring-wrap">
          <svg class="timer-svg" viewBox="0 0 220 220" aria-hidden="true">
            <circle class="timer-track" cx="110" cy="110" r="${RING_RADIUS}"></circle>
            <circle
              id="timer-progress"
              class="timer-progress"
              cx="110"
              cy="110"
              r="${RING_RADIUS}"
              stroke-dasharray="${RING_CIRCUMFERENCE}"
              stroke-dashoffset="0"
            ></circle>
          </svg>
          <div class="timer-readout">
            <span class="timer-digits" id="timer-digits">${formatClock(remainingSec)}</span>
            <span class="timer-state" id="timer-state">Bereit</span>
          </div>
        </div>

        <div class="row-wrap" style="justify-content: center;">
          <button type="button" class="btn btn-lavender" id="med-main-btn">Starten</button>
          <button type="button" class="btn btn-ghost" id="med-cancel-btn" hidden>Abbrechen</button>
        </div>

        <div class="row-wrap mt-3" style="justify-content: center;">
          <button type="button" class="btn btn-ghost btn-sm" id="med-mute-btn" aria-pressed="${muted}">
            ${muted ? 'Gong: Stumm' : 'Gong: An'}
          </button>
          <button type="button" class="btn btn-ghost btn-sm" id="med-test-gong">
            Gong testen
          </button>
        </div>

        <div class="row-wrap mt-2" style="justify-content: center;">
          <button type="button" class="btn btn-ghost btn-sm" id="med-bowls-btn" aria-pressed="${bowlsEnabled}">
            ${bowlsEnabled ? 'Klangschalen: An' : 'Klangschalen: Aus'}
          </button>
          <button type="button" class="btn btn-ghost btn-sm" id="med-test-bowls">
            Klangschalen testen
          </button>
        </div>
      </section>

      <div class="section-heading">
        <span>Optionale Anleitungen</span>
      </div>

      <div>
        ${GUIDES.map(
          (g) => `
            <details class="guide-item">
              <summary>${g.title}</summary>
              <div class="guide-body">${g.body}</div>
            </details>
          `
        ).join('')}
      </div>
    `;

    bindEvents();
    updateDisplay();
  }

  function startTimer() {
    stopTimer();
    unlockAudio();
    if (!state.preferences.meditationMuted && (status === 'idle' || status === 'done')) {
      playGong('start');
    }
    if (state.preferences.meditationBowlsEnabled !== false) {
      startSingingBowls();
    }
    if (status === 'done') {
      remainingSec = totalSec;
    }
    status = 'running';
    updateDisplay();

    timerId = setInterval(() => {
      if (status !== 'running') return;
      remainingSec -= 1;
      if (remainingSec <= 0) {
        remainingSec = 0;
        status = 'done';
        stopTimer();
        stopSingingBowls();
        if (!state.preferences.meditationMuted) {
          playGong('end');
        }
        showToast('Meditation beendet');
      }
      updateDisplay();
    }, 1000);
  }

  function bindEvents() {
    container.querySelectorAll('[data-min]').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopTimer();
        stopSingingBowls();
        selectedMin = Number(btn.dataset.min);
        totalSec = selectedMin * 60;
        remainingSec = totalSec;
        status = 'idle';
        state.preferences.lastMeditationMinutes = selectedMin;
        saveState(state);
        render();
      });
    });

    container.querySelector('#med-main-btn')?.addEventListener('click', () => {
      if (status === 'running') {
        status = 'paused';
        stopTimer();
        stopSingingBowls();
        updateDisplay();
      } else {
        startTimer();
      }
    });

    container.querySelector('#med-cancel-btn')?.addEventListener('click', () => {
      stopTimer();
      stopSingingBowls();
      status = 'idle';
      remainingSec = totalSec;
      updateDisplay();
    });

    container.querySelector('#med-mute-btn')?.addEventListener('click', () => {
      state.preferences.meditationMuted = !state.preferences.meditationMuted;
      saveState(state);
      render();
    });

    container.querySelector('#med-test-gong')?.addEventListener('click', () => {
      unlockAudio();
      playGong('start');
    });

    container.querySelector('#med-bowls-btn')?.addEventListener('click', () => {
      const next = state.preferences.meditationBowlsEnabled === false;
      state.preferences.meditationBowlsEnabled = next;
      saveState(state);
      if (status === 'running') {
        unlockAudio();
        if (next) {
          startSingingBowls();
        } else {
          stopSingingBowls();
        }
      }
      render();
    });

    container.querySelector('#med-test-bowls')?.addEventListener('click', () => {
      unlockAudio();
      previewSingingBowls();
    });
  }

  render();
  registerCleanup(() => {
    stopTimer();
    stopSingingBowls(true);
  });
}
