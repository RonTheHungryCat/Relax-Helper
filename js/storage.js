/**
 * Relax-Helper — Local-First Storage Module
 * Handles all state persistence in localStorage, daily checklist resets,
 * fixed reflection questions, and JSON backup export/import.
 */

const STORAGE_KEY = 'relax_helper_state_v1';

export const REFLECTION_QUESTIONS = [
  { key: 'good', text: 'Was war heute gut?' },
  { key: 'energy', text: 'Was hat mir heute Energie gegeben?' },
  { key: 'letGo', text: 'Was darf ich für heute loslassen?' },
  { key: 'night', text: 'Was tut mir jetzt für die Nacht gut?' },
];

export const DEFAULT_CHECKLISTS = {
  morning: [
    { id: 'm1', label: 'Direkt Tageslicht ans Gesicht lassen', enabled: true },
    { id: 'm2', label: 'Ein Glas Wasser trinken', enabled: true },
    { id: 'm3', label: 'Kurz bewegen oder strecken', enabled: true },
    { id: 'm4', label: 'Ruhiger Start ohne News oder Social Media', enabled: true },
  ],
  evening: [
    { id: 'e1', label: 'Bildschirme dimmen oder Nachtmodus aktivieren', enabled: true },
    { id: 'e2', label: 'Letzter Kaffee / Koffein ist lange vorbei', enabled: true },
    { id: 'e3', label: 'Zimmer kurz lüften, kühl & dunkel machen', enabled: true },
    { id: 'e4', label: 'Handy aus dem direkten Blickfeld weglegen', enabled: true },
    { id: 'e5', label: 'Kurze ruhige Übergangszeit vor dem Schlafen', enabled: true },
  ],
};

export const DEFAULT_SCHEDULE = {
  morningTime: '07:30',
  pauseTime: '14:30',
  pauseEnabled: true,
  eveningRoutineTime: '21:30',
  reflectionTime: '22:00',
  sundayEnabled: true,
  sundayTime: '18:00',
  alarmMinutesBefore: 5,
};

export function createDefaultState() {
  return {
    version: 1,
    schedule: { ...DEFAULT_SCHEDULE },
    checklists: {
      morning: DEFAULT_CHECKLISTS.morning.map((item) => ({ ...item })),
      evening: DEFAULT_CHECKLISTS.evening.map((item) => ({ ...item })),
    },
    checklistChecks: {
      date: getTodayKey(),
      morning: [],
      evening: [],
    },
    reflections: {},
    brainDump: [],
    preferences: {
      meditationMuted: false,
      meditationBowlsEnabled: true,
      meditationSoundscape: 'bowls',
      meditationSoundVolume: 0.75,
      lastBreathPattern: '478',
      lastMeditationMinutes: 5,
    },
  };
}

/**
 * Returns local calendar date key in YYYY-MM-DD format.
 */
export function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateLong(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('de-DE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatDateShort(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('de-DE', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatTimeNow(date = new Date()) {
  return new Intl.DateTimeFormat('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function normalizeState(raw) {
  const def = createDefaultState();
  if (!raw || typeof raw !== 'object') return def;

  const state = {
    version: 1,
    schedule: { ...def.schedule, ...(raw.schedule || {}) },
    checklists: {
      morning: Array.isArray(raw.checklists?.morning)
        ? raw.checklists.morning.filter(isValidChecklistItem).map(cleanChecklistItem)
        : def.checklists.morning,
      evening: Array.isArray(raw.checklists?.evening)
        ? raw.checklists.evening.filter(isValidChecklistItem).map(cleanChecklistItem)
        : def.checklists.evening,
    },
    checklistChecks: {
      date: typeof raw.checklistChecks?.date === 'string' ? raw.checklistChecks.date : getTodayKey(),
      morning: Array.isArray(raw.checklistChecks?.morning) ? raw.checklistChecks.morning : [],
      evening: Array.isArray(raw.checklistChecks?.evening) ? raw.checklistChecks.evening : [],
    },
    reflections: raw.reflections && typeof raw.reflections === 'object' ? raw.reflections : {},
    brainDump: Array.isArray(raw.brainDump) ? raw.brainDump.filter(isValidDumpItem) : [],
    preferences: { ...def.preferences, ...(raw.preferences || {}) },
  };

  ensureTodayChecklist(state);
  return state;
}

function isValidChecklistItem(item) {
  return item && typeof item.id === 'string' && typeof item.label === 'string';
}

function cleanChecklistItem(item) {
  return {
    id: item.id,
    label: item.label.trim(),
    enabled: item.enabled !== false,
  };
}

function isValidDumpItem(item) {
  return item && typeof item.id === 'string' && typeof item.text === 'string';
}

/**
 * Automatically resets daily checklist ticks when the local calendar day changes.
 */
export function ensureTodayChecklist(state) {
  const today = getTodayKey();
  if (state.checklistChecks.date !== today) {
    state.checklistChecks = {
      date: today,
      morning: [],
      evening: [],
    };
    return true;
  }
  return false;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const state = normalizeState(parsed);
    saveState(state);
    return state;
  } catch (err) {
    console.warn('Relax-Helper: Zustand konnte nicht geladen werden, starte neu.', err);
    return createDefaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    console.warn('Relax-Helper: Zustand konnte nicht gespeichert werden.', err);
    return false;
  }
}

export function exportStateAsJson(state) {
  const payload = {
    app: 'Relax-Helper',
    exportedAt: new Date().toISOString(),
    data: state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `relax-helper-backup-${getTodayKey()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function importStateFromJson(jsonText) {
  const parsed = JSON.parse(jsonText);
  const candidate = parsed && parsed.app === 'Relax-Helper' && parsed.data ? parsed.data : parsed;
  if (!candidate || typeof candidate !== 'object') {
    throw new Error('Ungültige Backup-Datei.');
  }
  const hasKnownKey =
    'schedule' in candidate ||
    'checklists' in candidate ||
    'reflections' in candidate ||
    'brainDump' in candidate;
  if (!hasKnownKey) {
    throw new Error('Die Datei enthält keine erkennbaren Relax-Helper-Daten.');
  }
  return normalizeState(candidate);
}

export function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
