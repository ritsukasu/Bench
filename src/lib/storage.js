import { createId } from './id';
import { resolveLanguage } from './highlight';
import { sortNotes } from './notes';
import { createSeedNotes, createSeedSnippets } from './seed';
import { createTimerState, defaultTimerSettings, durationFor, timerLimits } from './timer';

export const STORAGE_KEY = 'bench:v1';
export const SCHEMA_VERSION = 1;
export const views = ['scratchpad', 'snippets', 'utilities', 'focus', 'settings'];
export const utilityTabs = ['json', 'color', 'encode'];

export function todayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

const defaultPrefs = { theme: 'dark', view: 'scratchpad', utilityTab: 'json' };
const emptyStats = () => ({ date: todayKey(), sessionsToday: 0, focusMinutesToday: 0, totalSessions: 0 });

export function createInitialState(prefs = defaultPrefs) {
  const notes = createSeedNotes();
  const snippets = createSeedSnippets();
  return {
    version: SCHEMA_VERSION,
    notes,
    snippets,
    activeNoteId: sortNotes(notes)[0].id,
    activeSnippetId: snippets[0].id,
    timer: createTimerState(),
    stats: emptyStats(),
    prefs: { ...defaultPrefs, ...prefs },
  };
}

export function createEmptyState(prefs = defaultPrefs) {
  return {
    version: SCHEMA_VERSION,
    notes: [],
    snippets: [],
    activeNoteId: null,
    activeSnippetId: null,
    timer: createTimerState(),
    stats: emptyStats(),
    prefs: { ...defaultPrefs, ...prefs },
  };
}

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const toTimestamp = (value, fallback) => (Number.isFinite(value) && value > 0 ? value : fallback);
const clampInt = (value, { min, max }, fallback) =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;

function normalizeNote(raw) {
  if (!isRecord(raw) || typeof raw.body !== 'string') return null;
  const now = Date.now();
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : createId(),
    body: raw.body,
    pinned: Boolean(raw.pinned),
    createdAt: toTimestamp(raw.createdAt, now),
    updatedAt: toTimestamp(raw.updatedAt, now),
  };
}

function normalizeSnippet(raw) {
  if (!isRecord(raw) || typeof raw.code !== 'string') return null;
  const now = Date.now();
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : createId(),
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : 'Untitled snippet',
    language: resolveLanguage(raw.language)?.id ?? 'javascript',
    tags: Array.isArray(raw.tags) ? [...new Set(raw.tags.filter((tag) => typeof tag === 'string').map((tag) => tag.trim().toLowerCase()).filter(Boolean))] : [],
    code: raw.code,
    createdAt: toTimestamp(raw.createdAt, now),
    updatedAt: toTimestamp(raw.updatedAt, now),
  };
}

function normalizeTimer(raw) {
  const base = createTimerState();
  if (!isRecord(raw)) return base;
  const source = isRecord(raw.settings) ? raw.settings : {};
  const settings = {
    workMinutes: clampInt(source.workMinutes, timerLimits.workMinutes, defaultTimerSettings.workMinutes),
    breakMinutes: clampInt(source.breakMinutes, timerLimits.breakMinutes, defaultTimerSettings.breakMinutes),
    longBreakMinutes: clampInt(source.longBreakMinutes, timerLimits.longBreakMinutes, defaultTimerSettings.longBreakMinutes),
    sessionsBeforeLongBreak: clampInt(source.sessionsBeforeLongBreak, timerLimits.sessionsBeforeLongBreak, defaultTimerSettings.sessionsBeforeLongBreak),
    chime: typeof source.chime === 'boolean' ? source.chime : defaultTimerSettings.chime,
    volume: Number.isFinite(source.volume) ? Math.min(1, Math.max(0, source.volume)) : defaultTimerSettings.volume,
  };
  const mode = ['work', 'break', 'longBreak'].includes(raw.mode) ? raw.mode : 'work';
  const status = ['idle', 'running', 'paused'].includes(raw.status) ? raw.status : 'idle';
  const fullDuration = durationFor(mode, settings);
  const running = status === 'running' && Number.isFinite(raw.endsAt);
  return {
    settings,
    mode,
    status: running ? 'running' : status === 'paused' ? 'paused' : 'idle',
    endsAt: running ? raw.endsAt : null,
    remainingMs: Number.isFinite(raw.remainingMs) && raw.remainingMs > 0 && raw.remainingMs <= fullDuration ? raw.remainingMs : fullDuration,
    cycleCount: clampInt(raw.cycleCount, { min: 0, max: settings.sessionsBeforeLongBreak }, 0),
  };
}

function normalizeStats(raw) {
  const today = todayKey();
  if (!isRecord(raw)) return emptyStats();
  const sameDay = raw.date === today;
  const count = (value) => (Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0);
  return {
    date: today,
    sessionsToday: sameDay ? count(raw.sessionsToday) : 0,
    focusMinutesToday: sameDay ? count(raw.focusMinutesToday) : 0,
    totalSessions: count(raw.totalSessions),
  };
}

/** Validates any persisted or imported payload and returns a complete, safe state object. Throws on unusable input. */
export function normalizeState(raw) {
  if (!isRecord(raw)) throw new Error('Backup is not a JSON object.');
  if (!Array.isArray(raw.notes) && !Array.isArray(raw.snippets)) throw new Error('No notes or snippets found in this file.');
  if (Number.isFinite(raw.version) && raw.version > SCHEMA_VERSION) {
    throw new Error(`This backup was made by a newer Bench (schema v${raw.version}).`);
  }

  const notes = (Array.isArray(raw.notes) ? raw.notes : []).map(normalizeNote).filter(Boolean);
  const snippets = (Array.isArray(raw.snippets) ? raw.snippets : []).map(normalizeSnippet).filter(Boolean);
  const prefs = isRecord(raw.prefs) ? raw.prefs : {};

  return {
    version: SCHEMA_VERSION,
    notes,
    snippets,
    activeNoteId: notes.some((note) => note.id === raw.activeNoteId) ? raw.activeNoteId : (sortNotes(notes)[0]?.id ?? null),
    activeSnippetId: snippets.some((snippet) => snippet.id === raw.activeSnippetId) ? raw.activeSnippetId : (snippets[0]?.id ?? null),
    timer: normalizeTimer(raw.timer),
    stats: normalizeStats(raw.stats),
    prefs: {
      theme: prefs.theme === 'light' ? 'light' : 'dark',
      view: views.includes(prefs.view) ? prefs.view : defaultPrefs.view,
      utilityTab: utilityTabs.includes(prefs.utilityTab) ? prefs.utilityTab : defaultPrefs.utilityTab,
    },
  };
}

export function loadState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return normalizeState(JSON.parse(stored));
  } catch {
    // Corrupt or inaccessible storage: start fresh with seed data rather than crash.
  }
  return createInitialState();
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function storageUsageBytes() {
  try {
    return new Blob([localStorage.getItem(STORAGE_KEY) ?? '']).size;
  } catch {
    return 0;
  }
}

export function createBackup(state) {
  return JSON.stringify({ app: 'bench', exportedAt: new Date().toISOString(), data: state }, null, 2);
}

export function parseBackup(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('That file isn’t valid JSON.');
  }
  const payload = isRecord(parsed) && isRecord(parsed.data) ? parsed.data : parsed;
  return normalizeState(payload);
}
