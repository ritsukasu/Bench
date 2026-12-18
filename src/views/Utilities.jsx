import { useMemo, useRef } from 'react';
import { AlertCircle, ArrowLeftRight, Binary, CheckCircle2, Eraser, FileJson, Palette, Sparkles } from 'lucide-react';
import { Button, CopyButton, PanelHeader, Segmented, Switch, useCopy } from '../components/ui';
import { compositeOver, contrastRatio, parseColor, readableTextOn, toHex, toHslString, toRgbString, wcagChecks } from '../lib/color';
import { base64Decode, base64Encode, urlDecode, urlEncode } from '../lib/encoding';
import { formatBytes, pluralize } from '../lib/format';
import { analyzeJson } from '../lib/json';
import { useSessionState } from '../lib/useSessionState';
import { useBench } from '../state/BenchStore';

const tabs = [
  { id: 'json', label: 'JSON', fullLabel: 'JSON Formatter', icon: FileJson },
  { id: 'color', label: 'Color', fullLabel: 'Color & Contrast', icon: Palette },
  { id: 'encode', label: 'Encode', fullLabel: 'Base64 & URL', icon: Binary },
];

const sampleJson = `{
  "service": "checkout-api",
  "version": "2.4.1",
  "healthy": true,
  "regions": ["ap-southeast-1", "eu-west-1"],
  "limits": { "rps": 1200, "burst": 300, "timeoutMs": 8000 },
  "owners": [{ "name": "Payments", "slack": "#team-payments" }]
}`;

function ToolLabel({ htmlFor, children, aside }) {
  return (
    <div className="mb-1.5 flex h-7 items-center justify-between gap-2">
      <label htmlFor={htmlFor} className="eyebrow">
        {children}
      </label>
      {aside && <div className="flex items-center gap-1.5">{aside}</div>}
    </div>
  );
}

function JsonTool() {
  const [input, setInput] = useSessionState('json-input', sampleJson);
  const [mode, setMode] = useSessionState('json-mode', 'beautify');
  const [indent, setIndent] = useSessionState('json-indent', 2);
  const inputRef = useRef(null);
  const result = useMemo(() => analyzeJson(input, { mode, indent }), [input, mode, indent]);

  const jumpToError = () => {
    if (result.status !== 'invalid' || !result.error.line) return;
    const textarea = inputRef.current;
    const lines = input.split('\n');
    const offset = lines.slice(0, result.error.line - 1).reduce((sum, line) => sum + line.length + 1, 0) + Math.max(0, result.error.column - 1);
    textarea.focus();
    textarea.setSelectionRange(offset, Math.min(offset + 1, input.length));
    const lineHeight = 24;
    textarea.scrollTop = Math.max(0, (result.error.line - 4) * lineHeight);
  };

  const lineCount = input.split('\n').length;

  return (
    <div className="grid min-h-0 gap-4 lg:grid-cols-2">
      <div className="flex min-h-0 flex-col">
        <ToolLabel
          htmlFor="json-input"
          aside={
            <>
              <Button size="sm" variant="ghost" onClick={() => setInput(sampleJson)}>
                <Sparkles size={13} aria-hidden />
                Sample
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setInput('')} disabled={!input}>
                <Eraser size={13} aria-hidden />
                Clear
              </Button>
            </>
          }
        >
          Input
        </ToolLabel>
        <div className="relative flex min-h-[300px] flex-1 overflow-hidden rounded-lg border border-line bg-canvas focus-within:border-accent/60 focus-within:ring-2 focus-within:ring-accent/20 lg:min-h-[440px]">
          <div aria-hidden className="tabular pointer-events-none select-none overflow-hidden border-r border-line py-2.5 pl-3 pr-2.5 text-right font-mono text-[12px] leading-6 text-fg-muted/70">
            {Array.from({ length: Math.min(lineCount, 9999) }, (_, index) => (
              <div key={index} className={result.status === 'invalid' && result.error.line === index + 1 ? 'text-danger' : ''}>
                {index + 1}
              </div>
            ))}
          </div>
          <textarea
            id="json-input"
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onScroll={(event) => {
              event.currentTarget.previousSibling.scrollTop = event.currentTarget.scrollTop;
            }}
            spellCheck={false}
            aria-invalid={result.status === 'invalid'}
            aria-describedby="json-status"
            placeholder='Paste JSON here, e.g. {"hello": "world"}'
            wrap="off"
            className="min-w-0 flex-1 resize-none bg-transparent px-3 py-2.5 font-mono text-[12.5px] leading-6 text-fg placeholder:text-fg-muted focus:outline-none [&:focus-visible]:outline-none"
          />
        </div>
      </div>

      <div className="flex min-h-0 flex-col">
        <ToolLabel
          htmlFor="json-output"
          aside={
            <>
              <Segmented
                size="sm"
                label="Output format"
                value={mode}
                onChange={setMode}
                options={[
                  { value: 'beautify', label: 'Beautify' },
                  { value: 'minify', label: 'Minify' },
                ]}
              />
              {mode === 'beautify' && (
                <Segmented
                  size="sm"
                  label="Indentation"
                  value={indent}
                  onChange={setIndent}
                  options={[
                    { value: 2, label: '2' },
                    { value: 4, label: '4' },
                    { value: 'tab', label: 'Tab' },
                  ]}
                />
              )}
            </>
          }
        >
          Output
        </ToolLabel>
        <div className="relative flex min-h-[300px] flex-1 flex-col overflow-hidden rounded-lg border border-line bg-canvas lg:min-h-[440px]">
          {result.status === 'valid' && (
            <>
              <textarea
                id="json-output"
                readOnly
                value={result.output}
                wrap={mode === 'minify' ? 'soft' : 'off'}
                spellCheck={false}
                className="min-h-0 flex-1 resize-none bg-transparent px-3 py-2.5 font-mono text-[12.5px] leading-6 text-fg focus:outline-none"
                style={{ tabSize: 2 }}
              />
              <div className="absolute right-2 top-2">
                <CopyButton text={result.output} message={mode === 'minify' ? 'Minified JSON copied' : 'Formatted JSON copied'} />
              </div>
            </>
          )}
          {result.status === 'empty' && (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
              <p className="text-[13px] text-fg-muted">Formatted output appears here as you type.</p>
              <Button size="sm" onClick={() => setInput(sampleJson)}>
                Load sample JSON
              </Button>
            </div>
          )}
          {result.status === 'invalid' && (
            <div className="flex flex-1 flex-col gap-3 p-4">
              <div className="rounded-lg border border-danger/30 bg-danger/5 p-3.5">
                <p className="flex items-center gap-2 text-[13px] font-semibold text-danger">
                  <AlertCircle size={15} aria-hidden />
                  {result.error.line ? `Line ${result.error.line}, column ${result.error.column}` : 'Invalid JSON'}
                </p>
                <p className="mt-1 text-[13px] text-fg-secondary">{result.error.message}</p>
                {result.error.lineText !== null && (
                  <pre className="mt-3 overflow-x-auto rounded-md border border-line bg-canvas px-3 py-2 font-mono text-[12px] leading-5 text-fg">
                    <span className="tabular mr-3 select-none text-fg-muted">{result.error.line}</span>
                    {result.error.lineText || ' '}
                    {'\n'}
                    <span className="select-none text-danger">
                      {' '.repeat(String(result.error.line).length + 3 + Math.max(0, result.error.column - 1))}^
                    </span>
                  </pre>
                )}
                {result.error.line && (
                  <Button size="sm" className="mt-3" onClick={jumpToError}>
                    Jump to error
                  </Button>
                )}
              </div>
              <p className="text-xs leading-5 text-fg-muted">Common causes: trailing commas, single quotes instead of double quotes, unquoted keys, or comments.</p>
            </div>
          )}
        </div>
      </div>

      <p id="json-status" role="status" className="tabular flex min-h-[20px] flex-wrap items-center gap-x-4 gap-y-1 text-xs text-fg-muted lg:col-span-2">
        {result.status === 'valid' && (
          <>
            <span className="flex items-center gap-1.5 font-medium text-accent">
              <CheckCircle2 size={13} aria-hidden /> Valid JSON
            </span>
            <span>Root: {result.shape.type}</span>
            <span>{pluralize(result.shape.keys, 'key')}</span>
            <span>Depth {result.shape.depth}</span>
            <span>
              {formatBytes(result.inputBytes)} → {formatBytes(result.outputBytes)}
            </span>
          </>
        )}
        {result.status === 'invalid' && <span className="font-medium text-danger">Invalid JSON — fix the highlighted line to see output</span>}
      </p>
    </div>
  );
}

function ColorSwatchInput({ id, label, value, onChange, parsed }) {
  return (
    <div>
      <label htmlFor={id} className="eyebrow mb-1.5 block">
        {label}
      </label>
      <div className="flex gap-2">
        <label className="relative h-9 w-9 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-line-strong" style={{ background: parsed ? toRgbString(parsed) : 'transparent' }}>
          <span className="sr-only">Pick {label.toLowerCase()} color</span>
          <input type="color" value={parsed ? toHex({ ...parsed, a: 1 }).toLowerCase() : '#000000'} onChange={(event) => onChange(event.target.value.toUpperCase())} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
        </label>
        <input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          spellCheck={false}
          aria-invalid={!parsed}
          aria-describedby={!parsed ? `${id}-error` : undefined}
          className={`field font-mono text-[13px] ${!parsed ? 'border-danger/60' : ''}`}
          placeholder="#6EE7B7, rgb(…), hsl(…)"
        />
      </div>
      <p id={`${id}-error`} className={`mt-1.5 min-h-[16px] text-xs ${parsed ? 'text-transparent' : 'text-danger'}`} aria-live="polite">
        {parsed ? '·' : 'Not a recognized color — try #RRGGBB, rgb(r, g, b) or hsl(h, s%, l%).'}
      </p>
    </div>
  );
}

function ColorTool() {
  const [source, setSource] = useSessionState('color-source', '#6EE7B7');
  const [foreground, setForeground] = useSessionState('color-fg', '#F4F4F5');
  const [background, setBackground] = useSessionState('color-bg', '#121214');
  const { copy, copiedKey } = useCopy();

  const parsedSource = parseColor(source);
  const parsedForeground = parseColor(foreground);
  const parsedBackground = parseColor(background);
  const ratio = parsedForeground && parsedBackground ? contrastRatio(parsedForeground, parsedBackground) : null;
  const displayForeground = parsedForeground && parsedBackground ? compositeOver(parsedForeground, { ...parsedBackground, a: 1 }) : null;

  const formats = parsedSource
    ? [
        { key: 'hex', label: 'HEX', value: toHex(parsedSource) },
        { key: 'rgb', label: 'RGB', value: toRgbString(parsedSource) },
        { key: 'hsl', label: 'HSL', value: toHslString(parsedSource) },
      ]
    : [];

  const verdict = ratio === null ? null : ratio >= 7 ? 'Excellent' : ratio >= 4.5 ? 'Good' : ratio >= 3 ? 'Large text only' : 'Poor';

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <section aria-labelledby="converter-heading" className="rounded-xl border border-line bg-surface p-4 md:p-5">
        <h3 id="converter-heading" className="mb-4 text-sm font-semibold tracking-heading">
          Converter
        </h3>
        <ColorSwatchInput id="color-source" label="Color" value={source} onChange={setSource} parsed={parsedSource} />
        <div
          className="mt-2 flex h-24 items-end rounded-lg border border-line p-3 font-mono text-xs transition-colors duration-200"
          style={{ background: parsedSource ? toRgbString(parsedSource) : 'var(--bg-canvas)', color: parsedSource ? readableTextOn(parsedSource) : 'var(--text-muted)' }}
        >
          {parsedSource ? toHex(parsedSource) : 'No color'}
        </div>
        <ul className="mt-4 space-y-2">
          {formats.map((format) => (
            <li key={format.key} className="flex items-center gap-3 rounded-lg border border-line bg-canvas py-1.5 pl-3 pr-1.5">
              <span className="w-9 text-2xs font-semibold text-fg-muted">{format.label}</span>
              <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-fg">{format.value}</code>
              <Button size="sm" variant="ghost" onClick={() => copy(format.value, { key: format.key, message: `${format.label} copied` })} aria-label={`Copy ${format.label} value`}>
                {copiedKey === format.key ? 'Copied' : 'Copy'}
              </Button>
            </li>
          ))}
        </ul>
        {parsedSource && (
          <div className="mt-4 flex gap-2">
            <Button size="sm" onClick={() => setForeground(toHex(parsedSource))}>
              Use as text
            </Button>
            <Button size="sm" onClick={() => setBackground(toHex(parsedSource))}>
              Use as background
            </Button>
          </div>
        )}
      </section>

      <section aria-labelledby="contrast-heading" className="rounded-xl border border-line bg-surface p-4 md:p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 id="contrast-heading" className="text-sm font-semibold tracking-heading">
            WCAG contrast
          </h3>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setForeground(background);
              setBackground(foreground);
            }}
          >
            <ArrowLeftRight size={13} aria-hidden />
            Swap
          </Button>
        </div>
        <div className="grid gap-x-4 sm:grid-cols-2">
          <ColorSwatchInput id="contrast-fg" label="Text" value={foreground} onChange={setForeground} parsed={parsedForeground} />
          <ColorSwatchInput id="contrast-bg" label="Background" value={background} onChange={setBackground} parsed={parsedBackground} />
        </div>

        <div
          className="mt-2 rounded-lg border border-line p-5 transition-colors duration-200"
          style={{ background: parsedBackground ? toRgbString({ ...parsedBackground, a: 1 }) : 'var(--bg-canvas)', color: displayForeground ? toRgbString(displayForeground) : 'var(--text-muted)' }}
        >
          <p className="text-2xl font-semibold tracking-heading">Large heading, 24px</p>
          <p className="mt-1.5 text-sm">Body copy at 14px — the quick brown fox jumps over the lazy dog.</p>
        </div>

        <div className="mt-5 flex items-baseline gap-3" aria-live="polite">
          <span className="tabular font-mono text-4xl font-semibold tracking-heading text-fg">{ratio === null ? '—' : `${(Math.floor(ratio * 100) / 100).toFixed(2)}:1`}</span>
          {verdict && <span className="text-sm font-medium text-fg-secondary">{verdict}</span>}
        </div>

        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {wcagChecks.map((check) => {
            const pass = ratio !== null && ratio >= check.min;
            return (
              <li key={check.id} className={`rounded-lg border px-3 py-2.5 transition-colors duration-150 ${pass ? 'border-accent/25 bg-accent/[0.06]' : 'border-danger/25 bg-danger/[0.06]'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-fg">{check.level}</span>
                  <span className={`rounded px-1.5 py-0.5 text-2xs font-bold uppercase tracking-wide ${pass ? 'bg-accent/15 text-accent' : 'bg-danger/15 text-danger'}`}>{ratio === null ? '—' : pass ? 'Pass' : 'Fail'}</span>
                </div>
                <p className="mt-1 text-2xs text-fg-muted">
                  {check.label} · {check.min}:1
                </p>
              </li>
            );
          })}
        </ul>
        {parsedForeground && parsedForeground.a < 1 && <p className="mt-3 text-xs text-fg-muted">Text color has transparency — contrast is measured after blending it onto the background.</p>}
      </section>
    </div>
  );
}

function EncodeTool() {
  const [format, setFormat] = useSessionState('encode-format', 'base64');
  const [direction, setDirection] = useSessionState('encode-direction', 'encode');
  const [input, setInput] = useSessionState('encode-input', 'Bench ⚡ — local-first tools for builders?q=a&b=c');
  const [urlSafe, setUrlSafe] = useSessionState('encode-urlsafe', false);
  const [plusAsSpace, setPlusAsSpace] = useSessionState('encode-plus', false);

  const result = useMemo(() => {
    if (!input) return { output: '' };
    try {
      if (format === 'base64') return { output: direction === 'encode' ? base64Encode(input, { urlSafe }) : base64Decode(input) };
      return { output: direction === 'encode' ? urlEncode(input) : urlDecode(input, { plusAsSpace }) };
    } catch (error) {
      return { error: error.message };
    }
  }, [format, direction, input, urlSafe, plusAsSpace]);

  const swap = () => {
    if (result.error) return;
    setInput(result.output);
    setDirection(direction === 'encode' ? 'decode' : 'encode');
  };

  const inputLabel = direction === 'encode' ? 'Plain text' : format === 'base64' ? 'Base64' : 'Encoded URL';
  const outputLabel = direction === 'encode' ? (format === 'base64' ? 'Base64' : 'Encoded URL') : 'Plain text';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          label="Encoding"
          value={format}
          onChange={setFormat}
          options={[
            { value: 'base64', label: 'Base64' },
            { value: 'url', label: 'URL' },
          ]}
        />
        <Segmented
          label="Direction"
          value={direction}
          onChange={setDirection}
          options={[
            { value: 'encode', label: 'Encode' },
            { value: 'decode', label: 'Decode' },
          ]}
        />
        {format === 'base64' && direction === 'encode' && (
          <label className="flex items-center gap-2 text-[13px] text-fg-secondary">
            <Switch checked={urlSafe} onChange={setUrlSafe} label="URL-safe alphabet" />
            URL-safe
          </label>
        )}
        {format === 'url' && direction === 'decode' && (
          <label className="flex items-center gap-2 text-[13px] text-fg-secondary">
            <Switch checked={plusAsSpace} onChange={setPlusAsSpace} label="Treat + as space" />
            Treat + as space
          </label>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <div className="flex flex-col">
          <ToolLabel
            htmlFor="encode-input"
            aside={
              <Button size="sm" variant="ghost" onClick={() => setInput('')} disabled={!input}>
                <Eraser size={13} aria-hidden />
                Clear
              </Button>
            }
          >
            {inputLabel}
          </ToolLabel>
          <textarea
            id="encode-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            rows={12}
            aria-invalid={Boolean(result.error)}
            aria-describedby="encode-error"
            placeholder={direction === 'encode' ? 'Type or paste text to encode…' : 'Paste an encoded string to decode…'}
            className={`field-area min-h-[240px] flex-1 break-all ${result.error ? 'border-danger/60' : ''}`}
          />
        </div>
        <div className="flex items-center justify-center lg:pt-8">
          <Button variant="secondary" onClick={swap} disabled={Boolean(result.error) || !input} aria-label="Use output as input and flip direction" title="Use output as input">
            <ArrowLeftRight size={14} aria-hidden />
            <span className="lg:hidden">Swap</span>
          </Button>
        </div>
        <div className="flex flex-col">
          <ToolLabel htmlFor="encode-output" aside={<CopyButton text={result.output ?? ''} disabled={!result.output} message={`${outputLabel} copied`} />}>
            {outputLabel}
          </ToolLabel>
          <textarea
            id="encode-output"
            readOnly
            value={result.error ? '' : result.output}
            rows={12}
            placeholder="Output appears here"
            className="field-area min-h-[240px] flex-1 break-all bg-surface"
          />
        </div>
      </div>
      <p id="encode-error" role="status" className={`flex min-h-[20px] items-center gap-1.5 text-xs ${result.error ? 'text-danger' : 'tabular text-fg-muted'}`}>
        {result.error ? (
          <>
            <AlertCircle size={13} aria-hidden />
            {result.error}
          </>
        ) : input ? (
          `${pluralize(input.length, 'char')} in → ${pluralize(result.output.length, 'char')} out`
        ) : (
          ''
        )}
      </p>
    </div>
  );
}

export function Utilities() {
  const { state, actions } = useBench();
  const activeTab = state.prefs.utilityTab;
  const tabRefs = useRef([]);

  const onTabKeyDown = (event, index) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const last = tabs.length - 1;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? last : event.key === 'ArrowRight' ? (index + 1) % tabs.length : (index - 1 + tabs.length) % tabs.length;
    actions.setUtilityTab(tabs[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelHeader title="Utilities">
        <div role="tablist" aria-label="Utility tools" className="flex gap-1">
          {tabs.map((tab, index) => {
            const selected = tab.id === activeTab;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                ref={(element) => (tabRefs.current[index] = element)}
                id={`tab-${tab.id}`}
                role="tab"
                type="button"
                aria-selected={selected}
                aria-controls={`panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => actions.setUtilityTab(tab.id)}
                onKeyDown={(event) => onTabKeyDown(event, index)}
                className={`relative flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium transition-colors duration-150 ${
                  selected ? 'bg-elevated text-fg' : 'text-fg-muted hover:text-fg'
                }`}
              >
                <Icon size={14} className={selected ? 'text-accent' : ''} aria-hidden />
                <span className="hidden sm:inline">{tab.fullLabel}</span>
                <span className="sm:hidden">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </PanelHeader>
      <div id={`panel-${activeTab}`} role="tabpanel" aria-labelledby={`tab-${activeTab}`} className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6" style={{ scrollbarGutter: 'stable' }}>
        <div className="mx-auto max-w-[1200px]">
          {activeTab === 'json' && <JsonTool />}
          {activeTab === 'color' && <ColorTool />}
          {activeTab === 'encode' && <EncodeTool />}
        </div>
      </div>
    </div>
  );
}
