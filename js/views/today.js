/**
 * Heute / Ablauf-Übersicht (Startseite)
 * Zeigt ruhig, welche Routine gerade ansteht, plus direkte Schnellzugriffe.
 */

import { getTodayKey, formatDateLong, ensureTodayChecklist } from '../storage.js';

function timeToMinutes(timeStr) {
  const [h, m] = (timeStr || '08:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function getGreeting(minutesNow) {
  if (minutesNow < 11 * 60) return 'Guten Morgen';
  if (minutesNow < 17 * 60) return 'Schönen Tag';
  if (minutesNow < 22 * 60) return 'Guten Abend';
  return 'Ruhige Nacht';
}

function getChecklistStats(state, kind) {
  const enabledItems = state.checklists[kind].filter((i) => i.enabled);
  const doneIds = new Set(state.checklistChecks[kind]);
  const done = enabledItems.filter((i) => doneIds.has(i.id)).length;
  return { done, total: enabledItems.length };
}

function getActiveRoutine(state, now) {
  const minsNow = now.getHours() * 60 + now.getMinutes();
  const isSunday = now.getDay() === 0;
  const s = state.schedule;

  const morningMin = timeToMinutes(s.morningTime);
  const pauseMin = timeToMinutes(s.pauseTime);
  const eveningMin = timeToMinutes(s.eveningRoutineTime);
  const reflectionMin = timeToMinutes(s.reflectionTime);
  const sundayMin = timeToMinutes(s.sundayTime);

  if (isSunday && s.sundayEnabled && minsNow >= sundayMin - 30 && minsNow < eveningMin) {
    return {
      key: 'sunday',
      tone: 'amber',
      badge: 'Sonntags-Impuls',
      title: 'Kurz in Ruhe ankommen',
      desc: 'Ein stiller Moment am Sonntagabend. Deine Wochenplanung bleibt separat in Google-Notizen und auf deinem Whiteboard.',
      primary: { label: 'Gedanken ablegen', route: 'braindump', cls: 'btn-amber' },
      secondary: { label: '5 Min atmen', route: 'breathing' },
    };
  }

  if (minsNow >= reflectionMin - 20 || minsNow < 4 * 60) {
    return {
      key: 'reflection',
      tone: 'lavender',
      badge: 'Abend-Reflexion',
      title: 'Den Tag ruhig abschließen',
      desc: 'Vier feste Fragen, um das Gute zu bemerken, den Rest loszulassen und gut in die Nacht zu finden.',
      primary: { label: 'Reflexion öffnen', route: 'reflection', cls: 'btn-lavender' },
      secondary: { label: '4-7-8 Atmung', route: 'breathing' },
    };
  }

  if (minsNow >= eveningMin - 45) {
    return {
      key: 'evening',
      tone: 'lavender',
      badge: 'Abend-Schlafhygiene',
      title: 'Sanft herunterfahren',
      desc: 'Bildschirme dimmen, den Raum vorbereiten und dem Kopf eine ruhige Landebahn für den Schlaf geben.',
      primary: { label: 'Abend-Checkliste', route: 'checklists', param: 'evening', cls: 'btn-lavender' },
      secondary: { label: 'Meditation', route: 'meditation' },
    };
  }

  if (s.pauseEnabled && minsNow >= pauseMin - 60 && minsNow < eveningMin - 45) {
    return {
      key: 'pause',
      tone: 'sage',
      badge: 'Entspannung / Pause',
      title: 'Eine kleine Pause zwischendurch',
      desc: 'Drei bis fünf Minuten ruhiges Atmen oder Stille reichen oft aus, um das Nervensystem zu entlasten.',
      primary: { label: 'Atemübung starten', route: 'breathing', cls: 'btn-primary' },
      secondary: { label: 'Meditation', route: 'meditation' },
    };
  }

  return {
    key: 'morning',
    tone: 'sage',
    badge: 'Morgen-Routine',
    title: 'Ruhig in den Tag starten',
    desc: `Ab ${s.morningTime || '07:30'} Uhr: Tageslicht, Wasser, kurze Bewegung – bewusst ohne Hektik oder News.`,
    primary: { label: 'Morgen-Checkliste', route: 'checklists', param: 'morning', cls: 'btn-primary' },
    secondary: { label: 'Kohärenz atmen', route: 'breathing' },
  };
}

export function renderToday(container, { state, navigate }) {
  ensureTodayChecklist(state);
  const now = new Date();
  const todayKey = getTodayKey(now);
  const minsNow = now.getHours() * 60 + now.getMinutes();
  const isSunday = now.getDay() === 0;
  const active = getActiveRoutine(state, now);

  const morningStats = getChecklistStats(state, 'morning');
  const eveningStats = getChecklistStats(state, 'evening');
  const hasTodayReflection = Boolean(
    state.reflections[todayKey] &&
      Object.values(state.reflections[todayKey]).some((v) => String(v || '').trim().length > 0)
  );
  const dumpCount = state.brainDump.length;

  const rhythmItems = [
    {
      key: 'morning',
      tone: 'sage',
      time: state.schedule.morningTime,
      name: 'Morgen-Routine',
      sub: morningStats.total ? `${morningStats.done} von ${morningStats.total} erledigt` : 'Checkliste anpassen',
      done: morningStats.total > 0 && morningStats.done === morningStats.total,
      route: 'checklists',
      param: 'morning',
    },
    ...(state.schedule.pauseEnabled
      ? [
          {
            key: 'pause',
            tone: 'sage',
            time: state.schedule.pauseTime,
            name: 'Entspannung / Pause',
            sub: 'Kurze Atmung oder Stille',
            done: false,
            route: 'breathing',
          },
        ]
      : []),
    ...(isSunday && state.schedule.sundayEnabled
      ? [
          {
            key: 'sunday',
            tone: 'amber',
            time: state.schedule.sundayTime,
            name: 'Sonntags-Impuls',
            sub: 'Ruhig ankommen (Planung bleibt separat)',
            done: false,
            route: 'braindump',
          },
        ]
      : []),
    {
      key: 'evening',
      tone: 'lavender',
      time: state.schedule.eveningRoutineTime,
      name: 'Abend-Schlafhygiene',
      sub: eveningStats.total ? `${eveningStats.done} von ${eveningStats.total} erledigt` : 'Checkliste anpassen',
      done: eveningStats.total > 0 && eveningStats.done === eveningStats.total,
      route: 'checklists',
      param: 'evening',
    },
    {
      key: 'reflection',
      tone: 'lavender',
      time: state.schedule.reflectionTime,
      name: 'Abend-Reflexion',
      sub: hasTodayReflection ? 'Heute bereits ausgefüllt' : '4 feste Fragen zum Tagesabschluss',
      done: hasTodayReflection,
      route: 'reflection',
    },
  ];

  container.innerHTML = `
    <header class="page-header">
      <div class="page-eyebrow">${formatDateLong(todayKey)} · ${getGreeting(minsNow)}</div>
      <h1 class="page-title page-title--home">Relax-Helper · <span class="home-slogan">Ruhe, Schlaf &amp; klare Routinen</span></h1>
      <p class="page-subtitle">Kein Druck, keine Aufgabenlisten – einfach dein ruhiger Rahmen für Erholung und Schlaf.</p>
    </header>

    <section class="card card-hero" data-tone="${active.tone}" aria-label="Aktuelle Routine">
      <span class="hero-badge">${active.badge}</span>
      <h2 class="hero-title">${active.title}</h2>
      <p class="hero-desc">${active.desc}</p>
      <div class="hero-actions">
        <button class="btn ${active.primary.cls}" data-nav="${active.primary.route}" ${active.primary.param ? `data-param="${active.primary.param}"` : ''}>
          ${active.primary.label}
        </button>
        <button class="btn btn-ghost" data-nav="${active.secondary.route}" ${active.secondary.param ? `data-param="${active.secondary.param}"` : ''}>
          ${active.secondary.label}
        </button>
      </div>
    </section>

    <div class="section-heading">
      <h2 class="card-heading" style="margin:0;">Schnellzugriff</h2>
    </div>

    <div class="grid-4" role="region" aria-label="Schnellzugriffe">
      <button class="quick-tile" data-nav="breathing">
        <span class="tile-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="8"></circle>
            <circle cx="12" cy="12" r="3"></circle>
          </svg>
        </span>
        <div>
          <p class="tile-title">Atmung</p>
          <p class="tile-meta">4-7-8, Box, Kohärenz</p>
        </div>
      </button>

      <button class="quick-tile" data-nav="meditation">
        <span class="tile-icon lavender">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="13" r="8"></circle>
            <path d="M12 9v4l2.5 2"></path>
            <path d="M9 2h6"></path>
          </svg>
        </span>
        <div>
          <p class="tile-title">Meditation</p>
          <p class="tile-meta">3–15 Min mit Gong</p>
        </div>
      </button>

      <button class="quick-tile" data-nav="reflection">
        <span class="tile-icon lavender">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"></path>
          </svg>
        </span>
        <div>
          <p class="tile-title">Reflexion</p>
          <p class="tile-meta">${hasTodayReflection ? 'Heute notiert' : '4 feste Fragen'}</p>
        </div>
      </button>

      <button class="quick-tile" data-nav="braindump">
        <span class="tile-icon amber">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 17l6-6 4 4 6-6"></path>
            <path d="M4 7h6"></path>
          </svg>
        </span>
        <div>
          <p class="tile-title">Gedanken-Parkplatz</p>
          <p class="tile-meta">${dumpCount === 0 ? 'Kopf ist leer' : `${dumpCount} abgelegt`}</p>
        </div>
      </button>
    </div>

    <div class="section-heading">
      <h2 class="card-heading" style="margin:0;">Heutiger Ablauf</h2>
      <button class="btn btn-ghost btn-sm" data-nav="settings">Zeiten anpassen</button>
    </div>

    <div class="rhythm-list">
      ${rhythmItems
        .map((item) => {
          const isCurrent = item.key === active.key;
          const statusLabel = item.done ? '● Erledigt' : isCurrent ? '◆ Jetzt' : '';
          const statusClass = item.done ? 'done' : isCurrent ? 'now' : '';
          return `
            <button class="rhythm-row ${isCurrent ? 'is-current' : ''}" data-tone="${item.tone}" data-nav="${item.route}" ${item.param ? `data-param="${item.param}"` : ''}>
              <span class="rhythm-time">${item.time}</span>
              <div class="rhythm-info">
                <div class="rhythm-name">${item.name}</div>
                <div class="rhythm-sub">${item.sub}</div>
              </div>
              ${statusLabel ? `<span class="rhythm-status ${statusClass}">${statusLabel}</span>` : ''}
            </button>
          `;
        })
        .join('')}
    </div>

    <div class="calm-note mt-4">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10"></circle>
        <path d="M12 16v-4"></path>
        <path d="M12 8h.01"></path>
      </svg>
      <span>Aufgaben, Prioritäten und Wochenplanung bleiben bewusst außerhalb dieser App (Google-Notizen &amp; Whiteboard).</span>
    </div>
  `;

  container.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigate(btn.dataset.nav, btn.dataset.param || null);
    });
  });
}
