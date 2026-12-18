import { useRef, useState } from 'react';
import { AlertCircle, Download, FileUp, Moon, RotateCcw, Sun, Trash2 } from 'lucide-react';
import { Button, Kbd, PanelHeader, Segmented, useArmedAction } from '../components/ui';
import { downloadFile, readFileAsText } from '../lib/browser';
import { formatBytes, modKeyLabel, pluralize } from '../lib/format';
import { createBackup, parseBackup, storageUsageBytes, todayKey } from '../lib/storage';
import { useBench } from '../state/BenchStore';
import { useToast } from '../state/Toasts';

const shortcuts = [
  { keys: [modKeyLabel, 'K'], action: 'Open command palette' },
  { keys: ['N'], action: 'New note' },
  { keys: ['1', '–', '5'], action: 'Switch tool' },
  { keys: ['/'], action: 'Search notes or snippets' },
  { keys: [modKeyLabel, 'E'], action: 'Toggle Markdown preview' },
  { keys: ['C'], action: 'Copy selected snippet' },
  { keys: ['E'], action: 'Edit selected snippet' },
  { keys: [modKeyLabel, '↵'], action: 'Save snippet' },
  { keys: ['Space'], action: 'Start / pause focus timer' },
  { keys: ['Esc'], action: 'Close palette, cancel, clear search' },
];

function Section({ title, description, children }) {
  return (
    <section className="grid gap-4 border-b border-line py-7 first:pt-2 last:border-0 md:grid-cols-[220px_minmax(0,1fr)] md:gap-10">
      <div>
        <h3 className="text-sm font-semibold tracking-heading text-fg">{title}</h3>
        {description && <p className="mt-1 text-[13px] leading-5 text-fg-muted">{description}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export function Settings() {
  const { state, actions, saveStatus } = useBench();
  const toast = useToast();
  const fileInputRef = useRef(null);
  const [pendingImport, setPendingImport] = useState(null);
  const [importError, setImportError] = useState(null);
  const [importing, setImporting] = useState(false);

  const [resetArmed, triggerReset] = useArmedAction(() => {
    actions.resetToSample();
    toast('Sample data restored');
  });
  const [clearArmed, triggerClear] = useArmedAction(() => {
    actions.clearAll();
    toast('All notes and snippets cleared');
  });

  const exportBackup = async () => {
    if (await downloadFile(`bench-backup-${todayKey()}.json`, createBackup(state), 'application/json')) toast('Backup downloaded');
    else toast('Backup was cancelled', { tone: 'error' });
  };

  const onFileChosen = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setImportError(null);
    setPendingImport(null);
    setImporting(true);
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('That file is larger than 5 MB — it doesn’t look like a Bench backup.');
      const next = parseBackup(await readFileAsText(file));
      setPendingImport({ fileName: file.name, data: next });
    } catch (error) {
      setImportError(error.message);
    } finally {
      setImporting(false);
    }
  };

  const confirmImport = () => {
    actions.replaceState(pendingImport.data);
    toast(`Restored ${pluralize(pendingImport.data.notes.length, 'note')} and ${pluralize(pendingImport.data.snippets.length, 'snippet')}`);
    setPendingImport(null);
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelHeader title="Settings" />
      <div className="min-h-0 flex-1 overflow-y-auto px-4 md:px-8" style={{ scrollbarGutter: 'stable' }}>
        <div className="mx-auto max-w-[880px] pb-10">
          <Section title="Appearance" description="Dark is the default. Your choice is remembered on this device.">
            <Segmented
              label="Theme"
              value={state.prefs.theme}
              onChange={actions.setTheme}
              options={[
                { value: 'dark', label: 'Dark', icon: Moon },
                { value: 'light', label: 'Light', icon: Sun },
              ]}
            />
          </Section>

          <Section title="Backup" description="Export everything to a JSON file, or restore from one. Import replaces your current data.">
            <div className="flex flex-wrap gap-2">
              <Button onClick={exportBackup}>
                <Download size={14} aria-hidden />
                Export backup
              </Button>
              <Button onClick={() => fileInputRef.current?.click()} disabled={importing}>
                <FileUp size={14} aria-hidden />
                {importing ? 'Reading…' : 'Import backup'}
              </Button>
              <input ref={fileInputRef} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden onChange={onFileChosen} />
            </div>

            {importError && (
              <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2.5 text-[13px] text-danger">
                <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden />
                {importError}
              </p>
            )}

            {pendingImport && (
              <div role="alertdialog" aria-labelledby="import-title" aria-describedby="import-desc" className="mt-3 rounded-lg border border-line-strong bg-surface p-4">
                <p id="import-title" className="text-[13px] font-semibold text-fg">
                  Replace current data with {pendingImport.fileName}?
                </p>
                <p id="import-desc" className="tabular mt-1 text-[13px] text-fg-muted">
                  The backup has {pluralize(pendingImport.data.notes.length, 'note')} and {pluralize(pendingImport.data.snippets.length, 'snippet')}. You currently have{' '}
                  {pluralize(state.notes.length, 'note')} and {pluralize(state.snippets.length, 'snippet')} — export first if you want to keep them.
                </p>
                <div className="mt-3 flex gap-2">
                  <Button variant="primary" size="sm" onClick={confirmImport} autoFocus>
                    Replace data
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setPendingImport(null)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </Section>

          <Section title="Storage" description="Bench stores everything in this browser’s localStorage. Nothing is sent to a server.">
            <dl className="tabular grid max-w-md grid-cols-3 gap-2">
              {[
                ['Notes', state.notes.length],
                ['Snippets', state.snippets.length],
                ['Size', formatBytes(storageUsageBytes())],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg border border-line bg-surface px-3 py-2.5">
                  <dt className="text-2xs text-fg-muted">{label}</dt>
                  <dd className="font-mono text-[15px] font-medium text-fg">{value}</dd>
                </div>
              ))}
            </dl>
            {saveStatus.status === 'error' && (
              <p role="alert" className="mt-3 text-[13px] text-danger">
                The last save failed — storage may be full or disabled. Export a backup to keep your work.
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant={resetArmed ? 'danger' : 'secondary'} onClick={triggerReset}>
                <RotateCcw size={14} aria-hidden />
                {resetArmed ? 'Click again to replace with samples' : 'Restore sample data'}
              </Button>
              <Button variant={clearArmed ? 'danger' : 'ghost'} onClick={triggerClear}>
                <Trash2 size={14} aria-hidden />
                {clearArmed ? 'Click again to delete everything' : 'Clear all data'}
              </Button>
            </div>
          </Section>

          <Section title="Keyboard" description="Single-key shortcuts work whenever you aren’t typing in a field.">
            <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line">
              {shortcuts.map((shortcut) => (
                <li key={shortcut.action} className="flex items-center justify-between gap-4 bg-surface px-3.5 py-2.5 text-[13px]">
                  <span className="text-fg-secondary">{shortcut.action}</span>
                  <span className="flex items-center gap-1">
                    {shortcut.keys.map((key, index) => (key === '–' ? <span key={index} className="text-fg-muted">–</span> : <Kbd key={index}>{key}</Kbd>))}
                  </span>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>
    </div>
  );
}
