import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Braces, Pencil, Plus, Trash2, X } from 'lucide-react';
import { CodeBlock } from '../components/CodeBlock';
import { Button, CopyButton, EmptyState, IconButton, Kbd, PanelHeader, SearchField, useArmedAction } from '../components/ui';
import { copyText, insertAtCursor } from '../lib/browser';
import { formatRelativeTime, isEditableTarget, modKeyLabel, pluralize } from '../lib/format';
import { fuzzyMatch } from '../lib/fuzzy';
import { languages, resolveLanguage } from '../lib/highlight';
import { useBench } from '../state/BenchStore';
import { useToast } from '../state/Toasts';

const emptyDraft = { title: '', language: 'javascript', tagsText: '', code: '' };

function LanguageBadge({ language }) {
  const resolved = resolveLanguage(language);
  return (
    <span className="inline-flex h-5 items-center rounded border border-line bg-canvas px-1.5 font-mono text-2xs font-medium text-fg-secondary">
      {resolved?.short ?? language}
    </span>
  );
}

function matchesSnippet(snippet, query) {
  if (!query) return true;
  const needle = query.toLowerCase();
  if (snippet.title.toLowerCase().includes(needle)) return true;
  if (snippet.tags.some((tag) => tag.includes(needle))) return true;
  if (snippet.code.toLowerCase().includes(needle)) return true;
  return Boolean(fuzzyMatch(query, snippet.title));
}

function SnippetEditor({ initial, onCancel, onSave }) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState(null);
  const titleRef = useRef(null);
  const codeRef = useRef(null);
  const formId = useId();

  useEffect(() => {
    requestAnimationFrame(() => (initial.title ? codeRef.current : titleRef.current)?.focus());
  }, [initial.title]);

  const update = (field) => (value) => {
    setDraft((current) => ({ ...current, [field]: value }));
    if (error) setError(null);
  };

  const submit = (event) => {
    event?.preventDefault();
    if (!draft.code.trim()) {
      setError('Add some code before saving.');
      codeRef.current?.focus();
      return;
    }
    onSave({
      id: draft.id,
      title: draft.title.trim() || 'Untitled snippet',
      language: draft.language,
      tags: [...new Set(draft.tagsText.split(/[,\s]+/).map((tag) => tag.replace(/^#/, '').trim().toLowerCase()).filter(Boolean))],
      code: draft.code.replace(/\s+$/, ''),
    });
  };

  const onKeyDown = (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') submit(event);
    else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onCancel();
    }
  };

  return (
    <form onSubmit={submit} onKeyDown={onKeyDown} className="flex h-full min-h-0 flex-col" aria-label={draft.id ? 'Edit snippet' : 'New snippet'}>
      <PanelHeader
        title={draft.id ? 'Edit snippet' : 'New snippet'}
        leading={
          <IconButton label="Cancel" onClick={onCancel} className="-ml-1 md:hidden">
            <ArrowLeft size={16} aria-hidden />
          </IconButton>
        }
      >
        <Button size="sm" variant="ghost" onClick={onCancel} className="hidden sm:inline-flex">
          Cancel <Kbd className="h-4 px-1">Esc</Kbd>
        </Button>
        <Button size="sm" variant="primary" type="submit">
          Save
          <span className="hidden font-mono text-2xs opacity-70 sm:inline">{modKeyLabel}↵</span>
        </Button>
      </PanelHeader>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 md:p-6">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_160px]">
          <div>
            <label htmlFor={`${formId}-title`} className="eyebrow mb-1.5 block">
              Title
            </label>
            <input
              id={`${formId}-title`}
              ref={titleRef}
              value={draft.title}
              onChange={(event) => update('title')(event.target.value)}
              placeholder="e.g. Debounce with cancel"
              className="field"
              maxLength={120}
            />
          </div>
          <div>
            <label htmlFor={`${formId}-language`} className="eyebrow mb-1.5 block">
              Language
            </label>
            <select id={`${formId}-language`} value={draft.language} onChange={(event) => update('language')(event.target.value)} className="field cursor-pointer appearance-none bg-[length:12px] bg-[right_10px_center] bg-no-repeat pr-8" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2383838c' stroke-width='2.5' stroke-linecap='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")` }}>
              {languages.map((language) => (
                <option key={language.id} value={language.id}>
                  {language.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor={`${formId}-tags`} className="eyebrow mb-1.5 block">
            Tags <span className="normal-case tracking-normal">— comma or space separated</span>
          </label>
          <input id={`${formId}-tags`} value={draft.tagsText} onChange={(event) => update('tagsText')(event.target.value)} placeholder="utils, react, perf" className="field" />
        </div>
        <div className="flex min-h-[280px] flex-1 flex-col">
          <label htmlFor={`${formId}-code`} className="eyebrow mb-1.5 block">
            Code
          </label>
          <textarea
            id={`${formId}-code`}
            ref={codeRef}
            value={draft.code}
            onChange={(event) => update('code')(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Tab' && !event.shiftKey) {
                event.preventDefault();
                insertAtCursor(event.currentTarget, '  ', update('code'));
              }
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${formId}-error` : undefined}
            spellCheck={false}
            placeholder="Paste or write your snippet…"
            className={`field-area min-h-[280px] flex-1 ${error ? 'border-danger/60' : ''}`}
            rows={14}
          />
          {error && (
            <p id={`${formId}-error`} role="alert" className="mt-2 text-xs text-danger">
              {error}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}

function SnippetDetail({ snippet, onEdit, onBack }) {
  const { actions } = useBench();
  const toast = useToast();
  const [armed, triggerDelete] = useArmedAction(() => {
    actions.deleteSnippet(snippet.id);
    toast('Snippet deleted', { action: { label: 'Undo', onClick: () => actions.restoreSnippet(snippet) } });
  });
  const language = resolveLanguage(snippet.language);
  const lineCount = snippet.code.split('\n').length;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelHeader
        title={snippet.title}
        leading={
          <IconButton label="Back to snippets" onClick={onBack} className="-ml-1 md:hidden">
            <ArrowLeft size={16} aria-hidden />
          </IconButton>
        }
      >
        <IconButton label="Edit snippet (E)" onClick={onEdit}>
          <Pencil size={15} aria-hidden />
        </IconButton>
        {armed ? (
          <Button size="sm" variant="danger" onClick={triggerDelete} autoFocus>
            Confirm delete
          </Button>
        ) : (
          <IconButton label="Delete snippet" onClick={triggerDelete}>
            <Trash2 size={15} aria-hidden />
          </IconButton>
        )}
        <CopyButton text={snippet.code} variant="primary" message={`Copied “${snippet.title}”`} />
      </PanelHeader>
      <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6">
        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-fg-muted">
          <LanguageBadge language={snippet.language} />
          <span className="tabular">{pluralize(lineCount, 'line')}</span>
          <span aria-hidden>·</span>
          <span>Updated {formatRelativeTime(snippet.updatedAt)}</span>
          {snippet.tags.length > 0 && <span aria-hidden>·</span>}
          {snippet.tags.map((tag) => (
            <span key={tag} className="rounded-md bg-elevated px-1.5 py-0.5 font-mono text-2xs text-fg-secondary">
              #{tag}
            </span>
          ))}
        </div>
        <CodeBlock code={snippet.code} language={language?.id} />
        <p className="mt-3 flex items-center gap-1.5 text-2xs text-fg-muted">
          Press <Kbd>C</Kbd> to copy · <Kbd>E</Kbd> to edit
        </p>
      </div>
    </div>
  );
}

export function Snippets() {
  const { state, actions, intent } = useBench();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [languageFilter, setLanguageFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState(null);
  const [editing, setEditing] = useState(null);
  const [mobilePane, setMobilePane] = useState('list');
  const searchRef = useRef(null);
  const copyRef = useRef(null);

  const activeSnippet = state.snippets.find((snippet) => snippet.id === state.activeSnippetId) ?? null;

  const usedLanguages = useMemo(() => languages.filter((language) => state.snippets.some((snippet) => snippet.language === language.id)), [state.snippets]);
  const tagCounts = useMemo(() => {
    const counts = new Map();
    state.snippets.forEach((snippet) => snippet.tags.forEach((tag) => counts.set(tag, (counts.get(tag) ?? 0) + 1)));
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [state.snippets]);

  const visible = useMemo(
    () =>
      state.snippets
        .filter((snippet) => languageFilter === 'all' || snippet.language === languageFilter)
        .filter((snippet) => !tagFilter || snippet.tags.includes(tagFilter))
        .filter((snippet) => matchesSnippet(snippet, query.trim()))
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [state.snippets, languageFilter, tagFilter, query],
  );

  const startNew = () => {
    setEditing({ ...emptyDraft, language: languageFilter === 'all' ? 'javascript' : languageFilter, tagsText: tagFilter ?? '' });
    setMobilePane('detail');
  };

  const startEdit = (snippet) => {
    setEditing({ id: snippet.id, title: snippet.title, language: snippet.language, tagsText: snippet.tags.join(', '), code: snippet.code });
    setMobilePane('detail');
  };

  useEffect(() => {
    if (intent?.type === 'new-snippet') {
      startNew();
      actions.clearIntent();
    }
    // startNew only reads filter state; re-running on filter changes would reopen the editor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intent, actions]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (isEditableTarget(event.target) || event.metaKey || event.ctrlKey || event.altKey || editing) return;
      const key = event.key.toLowerCase();
      if (key === '/') {
        event.preventDefault();
        setMobilePane('list');
        requestAnimationFrame(() => searchRef.current?.focus());
      } else if (key === 'c' && activeSnippet) {
        event.preventDefault();
        copyRef.current?.(activeSnippet);
      } else if (key === 'e' && activeSnippet) {
        event.preventDefault();
        startEdit(activeSnippet);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSnippet, editing]);

  copyRef.current = async (snippet) => {
    if (await copyText(snippet.code)) toast(`Copied “${snippet.title}”`);
    else toast('Clipboard is blocked here — select and copy manually', { tone: 'error' });
  };

  const hasFilters = query || languageFilter !== 'all' || tagFilter;
  const clearFilters = () => {
    setQuery('');
    setLanguageFilter('all');
    setTagFilter(null);
  };

  if (state.snippets.length === 0 && !editing) {
    return (
      <EmptyState icon={Braces} title="No snippets yet" description="Save the code you reach for every week — tag it, search it, copy it in one click.">
        <Button variant="primary" onClick={startNew}>
          <Plus size={14} aria-hidden />
          New snippet
        </Button>
      </EmptyState>
    );
  }

  const chip = (selected) =>
    `inline-flex h-6 shrink-0 items-center rounded-md border px-2 text-xs font-medium transition-colors duration-150 ${
      selected ? 'border-accent/30 bg-accent/10 text-accent' : 'border-line text-fg-secondary hover:border-line-strong hover:text-fg'
    }`;

  return (
    <div className="grid h-full min-h-0 grid-cols-[minmax(0,1fr)] md:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)]">
      <section aria-label="Snippet list" className={`min-h-0 flex-col border-line md:flex md:border-r ${mobilePane === 'list' ? 'flex' : 'hidden'}`}>
        <PanelHeader title="Snippet Vault">
          <Button size="sm" onClick={startNew}>
            <Plus size={13} aria-hidden />
            New
          </Button>
        </PanelHeader>
        <div className="space-y-2.5 p-3 pb-2">
          <SearchField inputRef={searchRef} value={query} onChange={setQuery} placeholder="Search title, tag or code" />
          <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-0.5" role="group" aria-label="Filter by language">
            <button type="button" className={chip(languageFilter === 'all')} aria-pressed={languageFilter === 'all'} onClick={() => setLanguageFilter('all')}>
              All
            </button>
            {usedLanguages.map((language) => (
              <button key={language.id} type="button" className={chip(languageFilter === language.id)} aria-pressed={languageFilter === language.id} onClick={() => setLanguageFilter(languageFilter === language.id ? 'all' : language.id)}>
                {language.label}
              </button>
            ))}
          </div>
          {tagCounts.length > 0 && (
            <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-0.5" role="group" aria-label="Filter by tag">
              {tagCounts.map(([tag]) => (
                <button key={tag} type="button" className={`${chip(tagFilter === tag)} font-mono`} aria-pressed={tagFilter === tag} onClick={() => setTagFilter(tagFilter === tag ? null : tag)}>
                  #{tag}
                </button>
              ))}
            </div>
          )}
        </div>
        <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-3" aria-label="Snippets">
          {visible.map((snippet) => {
            const current = snippet.id === state.activeSnippetId && !editing;
            return (
              <li key={snippet.id}>
                <button
                  type="button"
                  aria-current={current ? 'true' : undefined}
                  onClick={() => {
                    actions.openSnippet(snippet.id);
                    setEditing(null);
                    setMobilePane('detail');
                  }}
                  className={`group w-full rounded-lg border px-3 py-2.5 text-left transition-colors duration-150 ${current ? 'border-line bg-elevated' : 'border-transparent hover:bg-surface'}`}
                >
                  <span className="flex items-center gap-2">
                    <span className={`min-w-0 flex-1 truncate text-[13px] font-medium ${current ? 'text-fg' : 'text-fg-secondary group-hover:text-fg'}`}>{snippet.title}</span>
                    <LanguageBadge language={snippet.language} />
                  </span>
                  <span className="mt-1 block truncate font-mono text-2xs text-fg-muted">{snippet.tags.length ? snippet.tags.map((tag) => `#${tag}`).join('  ') : snippet.code.split('\n')[0]}</span>
                </button>
              </li>
            );
          })}
          {visible.length === 0 && (
            <li>
              <EmptyState title="No snippets match" description={query ? `Nothing found for “${query}” with the current filters.` : 'No snippets for this filter.'}>
                {hasFilters && (
                  <Button size="sm" onClick={clearFilters}>
                    <X size={13} aria-hidden />
                    Clear filters
                  </Button>
                )}
                <Button size="sm" variant="primary" onClick={startNew}>
                  New snippet
                </Button>
              </EmptyState>
            </li>
          )}
        </ul>
      </section>

      <section aria-label="Snippet" className={`min-h-0 bg-surface/40 md:block ${mobilePane === 'detail' ? 'block' : 'hidden'}`}>
        {editing ? (
          <SnippetEditor
            key={editing.id ?? 'new'}
            initial={editing}
            onCancel={() => {
              setEditing(null);
              if (!activeSnippet) setMobilePane('list');
            }}
            onSave={(snippet) => {
              actions.saveSnippet(snippet);
              toast(snippet.id ? 'Snippet updated' : 'Snippet saved');
              setEditing(null);
            }}
          />
        ) : activeSnippet ? (
          <SnippetDetail key={activeSnippet.id} snippet={activeSnippet} onEdit={() => startEdit(activeSnippet)} onBack={() => setMobilePane('list')} />
        ) : (
          <EmptyState icon={Braces} title="Select a snippet" description="Choose one from the list to view, copy or edit it.">
            <Button variant="primary" onClick={startNew}>
              New snippet
            </Button>
          </EmptyState>
        )}
      </section>
    </div>
  );
}
