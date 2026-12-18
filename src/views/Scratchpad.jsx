import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Download, Eye, FilePlus2, NotebookPen, PenLine, Pin, PinOff, Trash2 } from 'lucide-react';
import { Button, EmptyState, IconButton, Kbd, PanelHeader, SearchField, Segmented, useArmedAction } from '../components/ui';
import { downloadFile, insertAtCursor } from '../lib/browser';
import { formatRelativeTime, isEditableTarget, modKeyLabel, pluralize, slugify } from '../lib/format';
import { fuzzyMatch } from '../lib/fuzzy';
import { renderMarkdown } from '../lib/markdown';
import { countText, deriveNoteExcerpt, deriveNoteTitle, sortNotes } from '../lib/notes';
import { useBench } from '../state/BenchStore';
import { useToast } from '../state/Toasts';

function NoteList({ notes, activeId, query, onQueryChange, onSelect, onCreate, searchRef }) {
  const now = Date.now();
  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelHeader title="Scratchpad">
        <Button size="sm" variant="secondary" onClick={() => onCreate()} aria-label="New note" title="New note (N)">
          <FilePlus2 size={13} aria-hidden />
          New
          <Kbd className="-mr-1 ml-0.5 h-4 min-w-[16px] px-1">N</Kbd>
        </Button>
      </PanelHeader>
      <div className="p-3 pb-2">
        <SearchField inputRef={searchRef} value={query} onChange={onQueryChange} placeholder="Filter notes" />
      </div>
      <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-3" aria-label="Notes">
        {notes.map((note) => {
          const current = note.id === activeId;
          const excerpt = deriveNoteExcerpt(note.body);
          return (
            <li key={note.id}>
              <button
                type="button"
                onClick={() => onSelect(note.id)}
                aria-current={current ? 'true' : undefined}
                className={`group w-full rounded-lg border px-3 py-2.5 text-left transition-colors duration-150 ease-out ${
                  current ? 'border-line bg-elevated' : 'border-transparent hover:bg-surface'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className={`min-w-0 flex-1 truncate text-[13px] font-medium ${current ? 'text-fg' : 'text-fg-secondary group-hover:text-fg'}`}>
                    {deriveNoteTitle(note.body)}
                  </span>
                  {note.pinned && <Pin size={12} className="shrink-0 rotate-45 text-accent" aria-label="Pinned" />}
                </span>
                <span className="mt-0.5 flex items-center gap-2 text-xs text-fg-muted">
                  <span className="tabular shrink-0">{formatRelativeTime(note.updatedAt, now)}</span>
                  {excerpt && <span className="min-w-0 truncate">{excerpt}</span>}
                </span>
              </button>
            </li>
          );
        })}
        {notes.length === 0 && query && (
          <li>
            <EmptyState title="No matching notes" description={`Nothing contains “${query}”.`}>
              <Button size="sm" onClick={() => onQueryChange('')}>
                Clear filter
              </Button>
              <Button size="sm" variant="primary" onClick={() => onCreate(`# ${query}\n\n`)}>
                Create “{query.length > 18 ? `${query.slice(0, 18)}…` : query}”
              </Button>
            </EmptyState>
          </li>
        )}
      </ul>
    </div>
  );
}

function SaveIndicator() {
  const { saveStatus } = useBench();
  const label = saveStatus.status === 'saving' ? 'Saving…' : saveStatus.status === 'error' ? 'Storage full — export a backup' : 'Saved';
  return (
    <span className={`flex items-center gap-1.5 ${saveStatus.status === 'error' ? 'text-danger' : ''}`}>
      <span
        className={`h-1.5 w-1.5 rounded-full transition-colors duration-200 ${
          saveStatus.status === 'saving' ? 'bg-warning' : saveStatus.status === 'error' ? 'bg-danger' : 'bg-accent'
        }`}
      />
      <span className="min-w-[52px]">{label}</span>
    </span>
  );
}

function NoteEditor({ note, onBack, editorRef }) {
  const { actions } = useBench();
  const toast = useToast();
  const [mode, setMode] = useState('edit');
  const [deleteArmed, triggerDelete] = useArmedAction(() => {
    actions.deleteNote(note.id);
    toast('Note deleted', { action: { label: 'Undo', onClick: () => actions.restoreNote(note) } });
  });

  const title = deriveNoteTitle(note.body);
  const stats = countText(note.body);
  const previewHtml = useMemo(() => (mode === 'preview' ? renderMarkdown(note.body) : ''), [mode, note.body]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === 'e') {
        event.preventDefault();
        setMode((current) => (current === 'edit' ? 'preview' : 'edit'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const previousMode = useRef(mode);
  useEffect(() => {
    if (mode === 'edit' && previousMode.current === 'preview') requestAnimationFrame(() => editorRef.current?.focus({ preventScroll: true }));
    previousMode.current = mode;
  }, [mode, editorRef]);

  const exportNote = async () => {
    const filename = `${slugify(title)}.md`;
    if (await downloadFile(filename, note.body.endsWith('\n') ? note.body : `${note.body}\n`, 'text/markdown')) toast(`Exported ${filename}`);
    else toast('Export was cancelled', { tone: 'error' });
  };

  const onEditorKeyDown = (event) => {
    if (event.key === 'Tab' && !event.shiftKey) {
      event.preventDefault();
      insertAtCursor(event.currentTarget, '  ', (body) => actions.updateNote(note.id, body));
    } else if (event.key === 'Escape') {
      event.currentTarget.blur();
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelHeader
        title={title}
        leading={
          <IconButton label="Back to notes" onClick={onBack} className="-ml-1 md:hidden">
            <ArrowLeft size={16} aria-hidden />
          </IconButton>
        }
      >
        <div className="hidden sm:block">
          <Segmented
            size="sm"
            label="Editor mode"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'edit', label: 'Edit', icon: PenLine },
              { value: 'preview', label: 'Preview', icon: Eye },
            ]}
          />
        </div>
        <IconButton
          label={mode === 'edit' ? `Preview (${modKeyLabel}E)` : `Edit (${modKeyLabel}E)`}
          className="sm:hidden"
          onClick={() => setMode(mode === 'edit' ? 'preview' : 'edit')}
        >
          {mode === 'edit' ? <Eye size={15} aria-hidden /> : <PenLine size={15} aria-hidden />}
        </IconButton>
        <span className="mx-1 hidden h-4 w-px bg-line sm:block" aria-hidden />
        <IconButton label={note.pinned ? 'Unpin note' : 'Pin to top'} active={note.pinned} onClick={() => actions.toggleNotePin(note.id)}>
          {note.pinned ? <PinOff size={15} aria-hidden /> : <Pin size={15} aria-hidden />}
        </IconButton>
        <IconButton label="Export as .md" onClick={exportNote}>
          <Download size={15} aria-hidden />
        </IconButton>
        {deleteArmed ? (
          <Button size="sm" variant="danger" onClick={triggerDelete} autoFocus>
            Confirm delete
          </Button>
        ) : (
          <IconButton label="Delete note" onClick={triggerDelete}>
            <Trash2 size={15} aria-hidden />
          </IconButton>
        )}
      </PanelHeader>

      <div className="relative min-h-0 flex-1">
        {mode === 'edit' ? (
          <textarea
            ref={editorRef}
            value={note.body}
            onChange={(event) => actions.updateNote(note.id, event.target.value)}
            onKeyDown={onEditorKeyDown}
            aria-label="Note content (Markdown)"
            placeholder={'# Title\n\nStart typing — Markdown is supported and everything autosaves.'}
            spellCheck
            className="absolute inset-0 h-full w-full resize-none bg-transparent px-5 py-5 font-mono text-[13.5px] leading-[23px] text-fg placeholder:text-fg-muted focus:outline-none md:px-8 md:py-6 [&:focus-visible]:outline-none"
          />
        ) : (
          <div className="absolute inset-0 overflow-y-auto px-5 py-5 md:px-8 md:py-6">
            {note.body.trim() ? (
              <article className="md-preview mx-auto max-w-[72ch]" dangerouslySetInnerHTML={{ __html: previewHtml }} />
            ) : (
              <EmptyState icon={Eye} title="Nothing to preview yet" description="Switch back to edit mode and write some Markdown.">
                <Button size="sm" onClick={() => setMode('edit')}>
                  Start writing
                </Button>
              </EmptyState>
            )}
          </div>
        )}
      </div>

      <footer className="tabular flex h-9 shrink-0 items-center gap-4 border-t border-line px-5 text-2xs text-fg-muted md:px-8">
        <span>{pluralize(stats.words, 'word')}</span>
        <span>{pluralize(stats.characters, 'char')}</span>
        <span className="hidden sm:inline">{pluralize(stats.lines, 'line')}</span>
        <span className="ml-auto flex items-center gap-3">
          <span className="hidden sm:inline">Edited {formatRelativeTime(note.updatedAt)}</span>
          <SaveIndicator />
        </span>
      </footer>
    </div>
  );
}

export function Scratchpad() {
  const { state, actions, intent } = useBench();
  const [query, setQuery] = useState('');
  const [mobilePane, setMobilePane] = useState('list');
  const editorRef = useRef(null);
  const searchRef = useRef(null);

  const notes = useMemo(() => {
    const sorted = sortNotes(state.notes);
    const trimmed = query.trim();
    if (!trimmed) return sorted;
    return sorted.filter((note) => note.body.toLowerCase().includes(trimmed.toLowerCase()) || fuzzyMatch(trimmed, deriveNoteTitle(note.body)));
  }, [state.notes, query]);

  const activeNote = state.notes.find((note) => note.id === state.activeNoteId) ?? null;
  const focusEditor = () => requestAnimationFrame(() => editorRef.current?.focus());

  const createNote = (body) => {
    actions.createNote(body);
    setQuery('');
    setMobilePane('editor');
    focusEditor();
  };

  useEffect(() => {
    if (intent?.type === 'focus-note') {
      setMobilePane('editor');
      focusEditor();
      actions.clearIntent();
    }
  }, [intent, actions]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === '/' && !isEditableTarget(event.target) && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        setMobilePane('list');
        requestAnimationFrame(() => searchRef.current?.focus());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (state.notes.length === 0) {
    return (
      <EmptyState icon={NotebookPen} title="Your scratchpad is empty" description="Notes autosave as you type and support Markdown with live preview.">
        <Button variant="primary" onClick={() => createNote()}>
          <FilePlus2 size={14} aria-hidden />
          New note
          <Kbd className="ml-1 border-accent-fg/20 bg-transparent text-accent-fg">N</Kbd>
        </Button>
        <Button onClick={() => createNote('# Today\n\n- [ ] ')}>Start a checklist</Button>
      </EmptyState>
    );
  }

  return (
    <div className="grid h-full min-h-0 grid-cols-[minmax(0,1fr)] md:grid-cols-[264px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)]">
      <section aria-label="Note list" className={`min-h-0 border-line md:block md:border-r ${mobilePane === 'list' ? 'block' : 'hidden'}`}>
        <NoteList
          notes={notes}
          activeId={state.activeNoteId}
          query={query}
          onQueryChange={setQuery}
          searchRef={searchRef}
          onCreate={createNote}
          onSelect={(id) => {
            actions.openNote(id);
            setMobilePane('editor');
          }}
        />
      </section>
      <section aria-label="Editor" className={`min-h-0 bg-surface/40 md:block ${mobilePane === 'editor' ? 'block' : 'hidden'}`}>
        {activeNote ? (
          <NoteEditor key={activeNote.id} note={activeNote} editorRef={editorRef} onBack={() => setMobilePane('list')} />
        ) : (
          <EmptyState icon={NotebookPen} title="No note selected" description="Pick a note from the list or start a fresh one.">
            <Button variant="primary" onClick={() => createNote()}>
              New note
            </Button>
          </EmptyState>
        )}
      </section>
    </div>
  );
}
