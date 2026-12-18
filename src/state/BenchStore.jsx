import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createId } from '../lib/id';
import { sortNotes } from '../lib/notes';
import { createEmptyState, createInitialState, loadState, saveState, todayKey } from '../lib/storage';
import { durationFor } from '../lib/timer';

const BenchContext = createContext(null);

const withPrefs = (state, prefs) => ({ ...state, prefs: { ...state.prefs, ...prefs } });

export function BenchProvider({ children }) {
  const [state, setState] = useState(loadState);
  const [saveStatus, setSaveStatus] = useState({ status: 'saved', at: Date.now() });
  const [intent, setIntent] = useState(null);
  const latestState = useRef(state);
  const isFirstSave = useRef(true);

  useEffect(() => {
    latestState.current = state;
    if (isFirstSave.current) {
      isFirstSave.current = false;
      saveState(state);
      return undefined;
    }
    setSaveStatus((current) => (current.status === 'saving' ? current : { ...current, status: 'saving' }));
    const handle = setTimeout(() => {
      setSaveStatus({ status: saveState(state) ? 'saved' : 'error', at: Date.now() });
    }, 300);
    return () => clearTimeout(handle);
  }, [state]);

  useEffect(() => {
    const flush = () => saveState(latestState.current);
    window.addEventListener('pagehide', flush);
    return () => window.removeEventListener('pagehide', flush);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = state.prefs.theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', state.prefs.theme === 'light' ? '#FAFAFA' : '#0A0A0B');
  }, [state.prefs.theme]);

  const actions = useMemo(
    () => ({
      setView: (view) => setState((s) => (s.prefs.view === view ? s : withPrefs(s, { view }))),
      openUtility: (utilityTab) => setState((s) => withPrefs(s, { view: 'utilities', utilityTab })),
      setUtilityTab: (utilityTab) => setState((s) => withPrefs(s, { utilityTab })),
      setTheme: (theme) => setState((s) => withPrefs(s, { theme })),
      toggleTheme: () => setState((s) => withPrefs(s, { theme: s.prefs.theme === 'dark' ? 'light' : 'dark' })),

      requestIntent: (type, payload) => setIntent({ type, payload, nonce: createId() }),
      clearIntent: () => setIntent(null),

      createNote: (body = '') => {
        const now = Date.now();
        const note = { id: createId(), body, pinned: false, createdAt: now, updatedAt: now };
        setState((s) => withPrefs({ ...s, notes: [note, ...s.notes], activeNoteId: note.id }, { view: 'scratchpad' }));
        return note.id;
      },
      updateNote: (id, body) =>
        setState((s) => ({ ...s, notes: s.notes.map((note) => (note.id === id ? { ...note, body, updatedAt: Date.now() } : note)) })),
      toggleNotePin: (id) =>
        setState((s) => ({ ...s, notes: s.notes.map((note) => (note.id === id ? { ...note, pinned: !note.pinned } : note)) })),
      deleteNote: (id) =>
        setState((s) => {
          const notes = s.notes.filter((note) => note.id !== id);
          const activeNoteId = s.activeNoteId === id ? (sortNotes(notes)[0]?.id ?? null) : s.activeNoteId;
          return { ...s, notes, activeNoteId };
        }),
      restoreNote: (note) => setState((s) => withPrefs({ ...s, notes: [note, ...s.notes.filter((item) => item.id !== note.id)], activeNoteId: note.id }, { view: 'scratchpad' })),
      openNote: (id) => setState((s) => withPrefs({ ...s, activeNoteId: id }, { view: 'scratchpad' })),

      saveSnippet: (draft) => {
        const id = draft.id ?? createId();
        const now = Date.now();
        setState((s) => {
          const existing = s.snippets.find((snippet) => snippet.id === id);
          const snippet = { ...draft, id, createdAt: existing?.createdAt ?? now, updatedAt: now };
          const snippets = existing ? s.snippets.map((item) => (item.id === id ? snippet : item)) : [snippet, ...s.snippets];
          return { ...s, snippets, activeSnippetId: id };
        });
        return id;
      },
      deleteSnippet: (id) =>
        setState((s) => {
          const index = s.snippets.findIndex((snippet) => snippet.id === id);
          const snippets = s.snippets.filter((snippet) => snippet.id !== id);
          const activeSnippetId = s.activeSnippetId === id ? (snippets[Math.min(index, snippets.length - 1)]?.id ?? null) : s.activeSnippetId;
          return { ...s, snippets, activeSnippetId };
        }),
      restoreSnippet: (snippet) => setState((s) => withPrefs({ ...s, snippets: [snippet, ...s.snippets.filter((item) => item.id !== snippet.id)], activeSnippetId: snippet.id }, { view: 'snippets' })),
      openSnippet: (id) => setState((s) => withPrefs({ ...s, activeSnippetId: id }, { view: 'snippets' })),

      updateTimer: (update) => setState((s) => ({ ...s, timer: typeof update === 'function' ? update(s.timer) : { ...s.timer, ...update } })),
      updateTimerSettings: (partial) =>
        setState((s) => {
          const settings = { ...s.timer.settings, ...partial };
          const timer = { ...s.timer, settings };
          if (timer.status === 'idle') timer.remainingMs = durationFor(timer.mode, settings);
          if (timer.cycleCount > settings.sessionsBeforeLongBreak) timer.cycleCount = settings.sessionsBeforeLongBreak;
          return { ...s, timer };
        }),
      recordFocusSession: (minutes) =>
        setState((s) => {
          const date = todayKey();
          const sameDay = s.stats.date === date;
          return {
            ...s,
            stats: {
              date,
              sessionsToday: (sameDay ? s.stats.sessionsToday : 0) + 1,
              focusMinutesToday: (sameDay ? s.stats.focusMinutesToday : 0) + minutes,
              totalSessions: s.stats.totalSessions + 1,
            },
          };
        }),

      replaceState: (next) => setState((s) => withPrefs(next, { view: s.prefs.view, theme: next.prefs.theme })),
      resetToSample: () => setState((s) => createInitialState({ theme: s.prefs.theme, view: s.prefs.view })),
      clearAll: () => setState((s) => createEmptyState({ theme: s.prefs.theme, view: s.prefs.view })),
    }),
    [],
  );

  const value = useMemo(() => ({ state, actions, saveStatus, intent }), [state, actions, saveStatus, intent]);
  return <BenchContext.Provider value={value}>{children}</BenchContext.Provider>;
}

export function useBench() {
  const context = useContext(BenchContext);
  if (!context) throw new Error('useBench must be used inside <BenchProvider>.');
  return context;
}
