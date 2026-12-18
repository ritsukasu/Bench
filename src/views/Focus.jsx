import { useEffect, useId } from 'react';
import { BellRing, Minus, Pause, Play, Plus, RotateCcw, SkipForward } from 'lucide-react';
import { Button, Kbd, PanelHeader, Segmented, Switch } from '../components/ui';
import { playChime } from '../lib/audio';
import { formatClock, isEditableTarget } from '../lib/format';
import { timerLimits, timerModes } from '../lib/timer';
import { useBench } from '../state/BenchStore';
import { useFocusTimer } from '../state/FocusTimer';
import { useToast } from '../state/Toasts';

const RING_SIZE = 280;
const STROKE = 4;
const RADIUS = (RING_SIZE - STROKE) / 2 - 6;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function ProgressRing({ progress, mode, running }) {
  const offset = CIRCUMFERENCE * (1 - Math.min(1, Math.max(0, progress)));
  const isFocus = mode === 'work';
  return (
    <svg viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`} className="h-full w-full -rotate-90" aria-hidden>
      <circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RADIUS} fill="none" stroke="var(--border-subtle)" strokeWidth={STROKE} />
      {Array.from({ length: 60 }, (_, index) => {
        const angle = (index / 60) * 2 * Math.PI;
        const inner = RADIUS + 10;
        const outer = RADIUS + (index % 5 === 0 ? 15 : 12);
        return (
          <line
            key={index}
            x1={RING_SIZE / 2 + inner * Math.cos(angle)}
            y1={RING_SIZE / 2 + inner * Math.sin(angle)}
            x2={RING_SIZE / 2 + outer * Math.cos(angle)}
            y2={RING_SIZE / 2 + outer * Math.sin(angle)}
            stroke="var(--border-strong)"
            strokeWidth={1}
          />
        );
      })}
      <circle
        cx={RING_SIZE / 2}
        cy={RING_SIZE / 2}
        r={RADIUS}
        fill="none"
        stroke={isFocus ? 'var(--accent)' : 'var(--text-secondary)'}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeDasharray={CIRCUMFERENCE}
        strokeDashoffset={offset}
        style={{ transition: running ? 'stroke-dashoffset 250ms linear' : 'stroke-dashoffset 200ms ease-out, stroke 200ms ease-out' }}
      />
    </svg>
  );
}

function Stepper({ label, value, unit, limits, onChange }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <label htmlFor={id} className="text-[13px] text-fg-secondary">
        {label}
      </label>
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label={`Decrease ${label.toLowerCase()}`}
          disabled={value <= limits.min}
          onClick={() => onChange(value - 1)}
          className="flex h-7 w-7 items-center justify-center rounded-md border border-line text-fg-secondary transition-colors hover:border-line-strong hover:text-fg active:bg-elevated disabled:opacity-40"
        >
          <Minus size={13} aria-hidden />
        </button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={limits.min}
          max={limits.max}
          value={value}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (Number.isFinite(next) && next >= limits.min && next <= limits.max) onChange(Math.round(next));
          }}
          className="tabular h-7 w-12 rounded-md border border-transparent bg-transparent text-center font-mono text-[13px] text-fg focus:border-accent/60 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button
          type="button"
          aria-label={`Increase ${label.toLowerCase()}`}
          disabled={value >= limits.max}
          onClick={() => onChange(value + 1)}
          className="flex h-7 w-7 items-center justify-center rounded-md border border-line text-fg-secondary transition-colors hover:border-line-strong hover:text-fg active:bg-elevated disabled:opacity-40"
        >
          <Plus size={13} aria-hidden />
        </button>
        <span className="w-8 pl-1 text-xs text-fg-muted">{unit}</span>
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-lg border border-line bg-canvas px-3 py-2.5">
      <p className="tabular font-mono text-lg font-semibold text-fg">{value}</p>
      <p className="text-2xs text-fg-muted">{label}</p>
    </div>
  );
}

export function Focus() {
  const { state, actions } = useBench();
  const timer = useFocusTimer();
  const toast = useToast();
  const { settings, mode, status, cycleCount } = timer;
  const running = status === 'running';

  useEffect(() => {
    const onKeyDown = (event) => {
      if (isEditableTarget(event.target) || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === ' ' && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        timer.toggle();
      } else if (event.key.toLowerCase() === 'r') {
        event.preventDefault();
        timer.reset();
      } else if (event.key.toLowerCase() === 's') {
        event.preventDefault();
        timer.skip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [timer]);

  const statusLabel = running ? 'In progress' : status === 'paused' ? 'Paused' : 'Ready';

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelHeader title="Focus">
        <span className="tabular hidden text-xs text-fg-muted sm:inline">
          {state.stats.sessionsToday} today · {state.stats.focusMinutesToday} min focused
        </span>
      </PanelHeader>
      <div className="min-h-0 flex-1 overflow-y-auto" style={{ scrollbarGutter: 'stable' }}>
        <div className="mx-auto grid max-w-[1040px] gap-8 p-4 md:p-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12">
          <section aria-label="Timer" className="flex flex-col items-center pt-2 md:pt-6">
            <Segmented
              label="Timer mode"
              value={mode}
              onChange={timer.setMode}
              options={Object.entries(timerModes).map(([value, { label }]) => ({ value, label }))}
            />

            <div className="relative mt-8 aspect-square w-full max-w-[300px]">
              <ProgressRing progress={timer.progress} mode={mode} running={running} />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="eyebrow">{timerModes[mode].label}</span>
                <span
                  role="timer"
                  aria-live="off"
                  aria-label={`${formatClock(timer.remainingMs)} remaining`}
                  className="tabular mt-1 font-mono text-[56px] font-medium leading-none tracking-[-0.04em] text-fg sm:text-[64px]"
                >
                  {formatClock(timer.remainingMs)}
                </span>
                <span className={`mt-3 flex items-center gap-1.5 text-xs ${running ? 'text-accent' : 'text-fg-muted'}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${running ? 'animate-pulse bg-accent' : 'bg-fg-muted'}`} />
                  {statusLabel}
                </span>
              </div>
            </div>

            <div className="mt-8 flex items-center gap-2">
              <Button variant="ghost" size="lg" onClick={timer.reset} aria-label="Reset timer (R)" title="Reset (R)" disabled={status === 'idle'}>
                <RotateCcw size={16} aria-hidden />
              </Button>
              <Button variant="primary" size="lg" onClick={timer.toggle} className="min-w-[132px]">
                {running ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
                {running ? 'Pause' : status === 'paused' ? 'Resume' : 'Start'}
              </Button>
              <Button variant="ghost" size="lg" onClick={timer.skip} aria-label="Skip to next interval (S)" title="Skip (S)">
                <SkipForward size={16} aria-hidden />
              </Button>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-2xs text-fg-muted">
              <Kbd>Space</Kbd> start/pause · <Kbd>R</Kbd> reset · <Kbd>S</Kbd> skip
            </p>

            <div className="mt-8 flex items-center gap-2" aria-label={`${cycleCount} of ${settings.sessionsBeforeLongBreak} sessions until a long break`} role="img">
              {Array.from({ length: settings.sessionsBeforeLongBreak }, (_, index) => (
                <span key={index} className={`h-1.5 w-6 rounded-full transition-colors duration-200 ${index < cycleCount ? 'bg-accent' : 'bg-elevated'}`} />
              ))}
            </div>
            <p className="tabular mt-2 text-xs text-fg-muted">
              {cycleCount >= settings.sessionsBeforeLongBreak ? 'Cycle complete — enjoy the long break' : `${settings.sessionsBeforeLongBreak - cycleCount} until long break`}
            </p>
          </section>

          <aside className="space-y-4">
            <section aria-labelledby="intervals-heading" className="rounded-xl border border-line bg-surface p-4">
              <h3 id="intervals-heading" className="mb-1 text-sm font-semibold tracking-heading">
                Intervals
              </h3>
              <div className="divide-y divide-line">
                <Stepper label="Focus" unit="min" value={settings.workMinutes} limits={timerLimits.workMinutes} onChange={(workMinutes) => actions.updateTimerSettings({ workMinutes })} />
                <Stepper label="Short break" unit="min" value={settings.breakMinutes} limits={timerLimits.breakMinutes} onChange={(breakMinutes) => actions.updateTimerSettings({ breakMinutes })} />
                <Stepper label="Long break" unit="min" value={settings.longBreakMinutes} limits={timerLimits.longBreakMinutes} onChange={(longBreakMinutes) => actions.updateTimerSettings({ longBreakMinutes })} />
                <Stepper
                  label="Long break every"
                  unit="runs"
                  value={settings.sessionsBeforeLongBreak}
                  limits={timerLimits.sessionsBeforeLongBreak}
                  onChange={(sessionsBeforeLongBreak) => actions.updateTimerSettings({ sessionsBeforeLongBreak })}
                />
              </div>
              {status !== 'idle' && <p className="mt-2 text-2xs text-fg-muted">Changes apply from the next interval.</p>}
            </section>

            <section aria-labelledby="sound-heading" className="rounded-xl border border-line bg-surface p-4">
              <div className="flex items-center justify-between">
                <h3 id="sound-heading" className="text-sm font-semibold tracking-heading">
                  Chime
                </h3>
                <Switch checked={settings.chime} onChange={(chime) => actions.updateTimerSettings({ chime })} label="Play chime when an interval ends" />
              </div>
              <p className="mt-1 text-xs text-fg-muted">A soft bell, synthesized in your browser.</p>
              <div className={`mt-4 flex items-center gap-3 transition-opacity ${settings.chime ? '' : 'pointer-events-none opacity-40'}`}>
                <label htmlFor="chime-volume" className="sr-only">
                  Chime volume
                </label>
                <input
                  id="chime-volume"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.volume}
                  disabled={!settings.chime}
                  onChange={(event) => actions.updateTimerSettings({ volume: Number(event.target.value) })}
                  className="h-1 flex-1 cursor-pointer accent-[var(--accent)]"
                />
                <span className="tabular w-9 text-right font-mono text-xs text-fg-secondary">{Math.round(settings.volume * 100)}%</span>
                <Button
                  size="sm"
                  disabled={!settings.chime}
                  onClick={() => (playChime(settings.volume) ? null : toast('Audio isn’t available in this browser', { tone: 'error' }))}
                >
                  <BellRing size={13} aria-hidden />
                  Test
                </Button>
              </div>
            </section>

            <section aria-label="Statistics" className="grid grid-cols-3 gap-2">
              <Stat label="Today" value={state.stats.sessionsToday} />
              <Stat label="Minutes" value={state.stats.focusMinutesToday} />
              <Stat label="All time" value={state.stats.totalSessions} />
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
