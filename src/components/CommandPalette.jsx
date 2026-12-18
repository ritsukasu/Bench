import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Binary,
  Braces,
  CornerDownLeft,
  Download,
  FileJson,
  FilePlus2,
  Moon,
  NotebookPen,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Search,
  Settings2,
  SquarePlus,
  Sun,
  Timer,
} from 'lucide-react';
import { downloadFile } from '../lib/browser';
import { formatRelativeTime } from '../lib/format';
import { fuzzyMatch, splitByIndices } from '../lib/fuzzy';
import { resolveLanguage } from '../lib/highlight';
import { deriveNoteTitle, sortNotes } from '../lib/notes';
import { createBackup, todayKey } from '../lib/storage';
import { useBench } from '../state/BenchStore';
import { useFocusTimer } from '../state/FocusTimer';
import { useToast } from '../state/Toasts';
import { Kbd, useMountTransition } from './ui';

const MAX_RESULTS = 40;

function useCommands(onClose) {
  const { state, actions } = useBench();
  const timer = useFocusTimer();
  const toast = useToast();

  return useMemo(() => {
    const running = timer.status === 'running';
    const actionItems = [
      { id: 'new-note', group: 'Actions', label: 'New note', icon: FilePlus2, keywords: 'create scratchpad markdown', shortcut: 'N', run: () => actions.createNote() },
      { id: 'new-snippet', group: 'Actions', label: 'New snippet', icon: SquarePlus, keywords: 'create code vault save', run: () => { actions.setView('snippets'); actions.requestIntent('new-snippet'); } },
      {
        id: 'timer-toggle',
        group: 'Actions',
        label: running ? 'Pause focus timer' : timer.status === 'paused' ? 'Resume focus timer' : 'Start focus timer',
        icon: running ? Pause : Play,
        keywords: 'pomodoro timer start stop pause focus',
        run: timer.toggle,
      },
      { id: 'timer-reset', group: 'Actions', label: 'Reset focus timer', icon: RotateCcw, keywords: 'pomodoro restart', run: timer.reset },
      {
        id: 'theme',
        group: 'Actions',
        label: state.prefs.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
        icon: state.prefs.theme === 'dark' ? Sun : Moon,
        keywords: 'toggle theme appearance dark light mode',
        run: actions.toggleTheme,
      },
      {
        id: 'export',
        group: 'Actions',
        label: 'Export backup (.json)',
        icon: Download,
        keywords: 'backup download save data',
        run: async () => {
          if (await downloadFile(`bench-backup-${todayKey()}.json`, createBackup(state), 'application/json')) toast('Backup downloaded');
          else toast('Backup was cancelled', { tone: 'error' });
        },
      },
    ];

    const navigation = [
      { id: 'go-scratchpad', label: 'Scratchpad', icon: NotebookPen, keywords: 'notes markdown', shortcut: '1', run: () => actions.setView('scratchpad') },
      { id: 'go-snippets', label: 'Snippet Vault', icon: Braces, keywords: 'code snippets', shortcut: '2', run: () => actions.setView('snippets') },
      { id: 'go-json', label: 'JSON Formatter', icon: FileJson, keywords: 'utilities validate beautify minify pretty', shortcut: '3', run: () => actions.openUtility('json') },
      { id: 'go-color', label: 'Color & Contrast', icon: Palette, keywords: 'utilities hex rgb hsl wcag converter', run: () => actions.openUtility('color') },
      { id: 'go-encode', label: 'Base64 & URL', icon: Binary, keywords: 'utilities encode decode encoder decoder', run: () => actions.openUtility('encode') },
      { id: 'go-focus', label: 'Focus Timer', icon: Timer, keywords: 'pomodoro', shortcut: '4', run: () => actions.setView('focus') },
      { id: 'go-settings', label: 'Settings', icon: Settings2, keywords: 'preferences backup import export', shortcut: '5', run: () => actions.setView('settings') },
    ].map((item) => ({ ...item, group: 'Go to' }));

    const notes = sortNotes(state.notes).map((note) => ({
      id: `note-${note.id}`,
      group: 'Notes',
      label: deriveNoteTitle(note.body),
      hint: note.pinned ? 'Pinned' : formatRelativeTime(note.updatedAt),
      icon: NotebookPen,
      keywords: note.body.slice(0, 400),
      run: () => actions.openNote(note.id),
    }));

    const snippets = state.snippets.map((snippet) => ({
      id: `snippet-${snippet.id}`,
      group: 'Snippets',
      label: snippet.title,
      hint: resolveLanguage(snippet.language)?.label,
      icon: Braces,
      keywords: `${snippet.tags.join(' ')} ${snippet.language}`,
      run: () => actions.openSnippet(snippet.id),
    }));

    return { actionItems, navigation, notes, snippets, createNoteFrom: (text) => actions.createNote(`# ${text}\n\n`), onClose };
  }, [state, actions, timer.status, timer.toggle, timer.reset, toast, onClose]);
}

function rankCommands(query, { actionItems, navigation, notes, snippets }) {
  const all = [...actionItems, ...navigation, ...notes, ...snippets];
  return all
    .map((item) => {
      const labelMatch = fuzzyMatch(query, item.label);
      const keywordMatch = item.keywords?.toLowerCase().includes(query.toLowerCase()) ? fuzzyMatch(query, item.keywords) : null;
      if (!labelMatch && !keywordMatch) return null;
      const labelScore = labelMatch ? labelMatch.score : -Infinity;
      const keywordScore = keywordMatch ? keywordMatch.score * 0.55 : -Infinity;
      return { ...item, score: Math.max(labelScore, keywordScore), indices: labelMatch?.indices ?? [] };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_RESULTS);
}

export function CommandPalette({ open, onClose }) {
  const { mounted, visible } = useMountTransition(open, 160);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const restoreFocus = useRef(null);
  const listId = useId();
  const commands = useCommands(onClose);

  useEffect(() => {
    if (open) {
      restoreFocus.current = document.activeElement;
      setQuery('');
      setActiveIndex(0);
    } else if (restoreFocus.current instanceof HTMLElement && document.contains(restoreFocus.current)) {
      restoreFocus.current.focus({ preventScroll: true });
    }
  }, [open]);

  const trimmed = query.trim();
  const sections = useMemo(() => {
    if (!trimmed) {
      return [
        { title: 'Actions', items: commands.actionItems },
        { title: 'Go to', items: commands.navigation },
        { title: 'Recent notes', items: commands.notes.slice(0, 4) },
      ].filter((section) => section.items.length);
    }
    const ranked = rankCommands(trimmed, commands);
    const create = {
      id: 'create-from-query',
      group: 'Actions',
      label: `Create note “${trimmed}”`,
      icon: FilePlus2,
      run: () => commands.createNoteFrom(trimmed),
      indices: [],
    };
    return [{ title: ranked.length ? 'Results' : null, items: [...ranked, create] }];
  }, [trimmed, commands]);

  const flatItems = useMemo(() => sections.flatMap((section) => section.items), [sections]);
  const resultCount = trimmed ? flatItems.length - 1 : null;

  useEffect(() => setActiveIndex(0), [trimmed]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${activeIndex}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  if (!mounted) return null;

  const runItem = (item) => {
    onClose();
    requestAnimationFrame(() => item.run());
  };

  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown' || (event.key === 'n' && event.ctrlKey)) {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % flatItems.length);
    } else if (event.key === 'ArrowUp' || (event.key === 'p' && event.ctrlKey)) {
      event.preventDefault();
      setActiveIndex((index) => (index - 1 + flatItems.length) % flatItems.length);
    } else if (event.key === 'Home' && !query) {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === 'End' && !query) {
      event.preventDefault();
      setActiveIndex(flatItems.length - 1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (flatItems[activeIndex]) runItem(flatItems[activeIndex]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose();
    } else if (event.key === 'Tab') {
      event.preventDefault();
    }
  };

  let runningIndex = -1;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[12vh] sm:pt-[14vh]" onKeyDown={onKeyDown}>
      <div
        aria-hidden
        onClick={onClose}
        className={`absolute inset-0 bg-[var(--overlay)] transition-opacity duration-150 ease-out ${visible ? 'opacity-100' : 'opacity-0'}`}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className={`relative w-full max-w-[600px] overflow-hidden rounded-xl border border-line-strong bg-surface shadow-[0_24px_64px_-24px_rgba(0,0,0,0.7)] transition-all duration-150 ease-out ${
          visible ? 'translate-y-0 scale-100 opacity-100' : '-translate-y-1 scale-[0.98] opacity-0'
        }`}
      >
        <div className="flex h-12 items-center gap-3 border-b border-line px-4">
          <Search size={16} className="shrink-0 text-fg-muted" aria-hidden />
          <input
            ref={inputRef}
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tools, notes, snippets, actions…"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={flatItems[activeIndex] ? `${listId}-${activeIndex}` : undefined}
            aria-autocomplete="list"
            spellCheck={false}
            className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-fg placeholder:text-fg-muted focus:outline-none"
          />
          <Kbd>Esc</Kbd>
        </div>

        <div ref={listRef} id={listId} role="listbox" aria-label="Commands" className="max-h-[min(420px,56vh)] overflow-y-auto overscroll-contain p-1.5">
          {sections.map((section) => (
            <div key={section.title ?? 'results'} role="presentation" className="pb-1">
              {section.title && <p className="eyebrow px-2.5 pb-1.5 pt-2">{section.title}</p>}
              {section.items.map((item) => {
                runningIndex += 1;
                const index = runningIndex;
                const active = index === activeIndex;
                const Icon = item.icon;
                return (
                  <div
                    key={item.id}
                    id={`${listId}-${index}`}
                    data-index={index}
                    role="option"
                    aria-selected={active}
                    onMouseMove={() => activeIndex !== index && setActiveIndex(index)}
                    onClick={() => runItem(item)}
                    className={`flex h-10 cursor-pointer items-center gap-3 rounded-lg px-2.5 text-[13.5px] transition-colors duration-100 ${
                      active ? 'bg-elevated text-fg' : 'text-fg-secondary'
                    }`}
                  >
                    <Icon size={15} className={active ? 'text-accent' : 'text-fg-muted'} aria-hidden />
                    <span className="min-w-0 flex-1 truncate">
                      {splitByIndices(item.label, item.indices).map((part, partIndex) =>
                        part.match ? (
                          <span key={partIndex} className="font-semibold text-accent">
                            {part.text}
                          </span>
                        ) : (
                          <span key={partIndex}>{part.text}</span>
                        ),
                      )}
                    </span>
                    {trimmed && item.group && <span className="hidden text-2xs text-fg-muted sm:inline">{item.group}</span>}
                    {item.hint && <span className="shrink-0 text-xs text-fg-muted">{item.hint}</span>}
                    {item.shortcut && !trimmed && <Kbd>{item.shortcut}</Kbd>}
                    {active && <CornerDownLeft size={13} className="shrink-0 text-fg-muted" aria-hidden />}
                  </div>
                );
              })}
            </div>
          ))}
          {resultCount === 0 && (
            <p className="px-2.5 pb-2 pt-1 text-[13px] text-fg-muted">
              Nothing matches “{trimmed}”. Press <Kbd>↵</Kbd> to turn it into a note.
            </p>
          )}
        </div>

        <div className="flex h-9 items-center gap-4 border-t border-line px-4 text-2xs text-fg-muted">
          <span className="flex items-center gap-1.5">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> navigate
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>↵</Kbd> open
          </span>
          <span className="ml-auto tabular">{resultCount !== null ? `${resultCount} result${resultCount === 1 ? '' : 's'}` : 'Bench'}</span>
        </div>
      </div>
    </div>
  );
}
