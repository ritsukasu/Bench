import { Command, Moon, Sun } from 'lucide-react';
import { formatClock, modKeyLabel } from '../lib/format';
import { timerModes } from '../lib/timer';
import { useBench } from '../state/BenchStore';
import { useFocusTimer } from '../state/FocusTimer';
import { navItems } from './navigation';
import { IconButton, Kbd } from './ui';

export function BenchMark({ className = '' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="14" fill="#121214" />
      <rect x=".5" y=".5" width="63" height="63" rx="13.5" fill="none" stroke="#fff" strokeOpacity=".08" />
      <path fill="#10B981" d="M25 19L29 21L29 37L21 41L17 39L17 23Z" />
      <path fill="#A7F3D0" d="M25 19L29 21L21 25L17 23Z" />
      <path fill="#6EE7B7" d="M17 23L21 25L21 41L17 39Z" />
      <path fill="#10B981" d="M27 32L41 39L41 41L37 43L23 36L23 34Z" />
      <path fill="#A7F3D0" d="M27 32L41 39L37 41L23 34Z" />
      <path fill="#6EE7B7" d="M23 34L37 41L37 43L23 36Z" />
      <path fill="#10B981" d="M43 28L47 30L47 46L39 50L35 48L35 32Z" />
      <path fill="#A7F3D0" d="M43 28L47 30L39 34L35 32Z" />
      <path fill="#6EE7B7" d="M35 32L39 34L39 50L35 48Z" />
      <path fill="#10B981" d="M25 13L51 26L51 30L39 36L13 23L13 19Z" />
      <path fill="#A7F3D0" d="M25 13L51 26L39 32L13 19Z" />
      <path fill="#6EE7B7" d="M13 19L39 32L39 36L13 23Z" />
    </svg>
  );
}

function TimerChip({ compact }) {
  const { state, actions } = useBench();
  const timer = useFocusTimer();
  const active = timer.status !== 'idle';
  if (!active) return null;
  const running = timer.status === 'running';
  const isCurrent = state.prefs.view === 'focus';

  return (
    <button
      type="button"
      onClick={() => actions.setView('focus')}
      aria-label={`${timerModes[timer.mode].label} ${running ? 'running' : 'paused'}, ${formatClock(timer.remainingMs)} left`}
      className={`group flex w-full items-center gap-2.5 rounded-lg border border-line bg-surface px-2.5 py-2 text-left transition-colors hover:border-line-strong ${
        compact ? 'justify-center px-0' : ''
      } ${isCurrent ? 'border-accent/25' : ''}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${running ? 'animate-pulse bg-accent' : 'bg-fg-muted'}`} />
      {!compact && (
        <span className="min-w-0 flex-1">
          <span className="block text-2xs font-medium text-fg-muted">{timerModes[timer.mode].label}{running ? '' : ' · paused'}</span>
          <span className="tabular block font-mono text-[13px] font-medium text-fg">{formatClock(timer.remainingMs)}</span>
        </span>
      )}
    </button>
  );
}

export function Sidebar({ onOpenPalette }) {
  const { state, actions } = useBench();
  const { view, theme } = state.prefs;

  return (
    <aside className="hidden w-[60px] shrink-0 flex-col border-r border-line bg-canvas md:flex lg:w-[216px]">
      <div className="flex h-14 items-center gap-2.5 px-3.5 lg:px-4">
        <BenchMark className="h-7 w-7 shrink-0" />
        <span className="hidden text-[15px] font-semibold tracking-heading text-fg lg:inline">Bench</span>
      </div>

      <div className="px-2.5 pb-2 lg:px-3">
        <button
          type="button"
          onClick={onOpenPalette}
          aria-label="Open command palette"
          title={`Command palette (${modKeyLabel}K)`}
          className="flex h-8 w-full items-center justify-center gap-2 rounded-lg border border-line bg-surface text-[13px] text-fg-muted transition-colors hover:border-line-strong hover:text-fg-secondary lg:justify-start lg:px-2.5"
        >
          <Command size={14} aria-hidden />
          <span className="hidden flex-1 text-left lg:inline">Search…</span>
          <span className="hidden gap-1 lg:flex">
            <Kbd>{modKeyLabel}</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>
      </div>

      <nav aria-label="Tools" className="flex-1 px-2.5 py-2 lg:px-3">
        <ul className="space-y-0.5">
          {navItems.map(({ id, label, icon: Icon, shortcut }) => {
            const current = view === id;
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => actions.setView(id)}
                  aria-current={current ? 'page' : undefined}
                  title={`${label} (${shortcut})`}
                  className={`group relative flex h-9 w-full items-center justify-center gap-2.5 rounded-lg text-[13px] font-medium transition-colors duration-150 ease-out lg:justify-start lg:px-2.5 ${
                    current ? 'bg-elevated text-fg' : 'text-fg-secondary hover:bg-surface hover:text-fg'
                  }`}
                >
                  {current && <span aria-hidden className="absolute -left-2.5 top-2 bottom-2 w-[2px] rounded-full bg-accent lg:-left-3" />}
                  <Icon size={16} className={current ? 'text-accent' : 'text-fg-muted group-hover:text-fg-secondary'} aria-hidden />
                  <span className="sr-only lg:not-sr-only lg:flex-1 lg:text-left">{label}</span>
                  <span aria-hidden className="hidden text-2xs font-mono text-fg-muted opacity-0 transition-opacity group-hover:opacity-100 lg:inline">
                    {shortcut}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="space-y-2 px-2.5 pb-4 lg:px-3">
        <div className="hidden lg:block">
          <TimerChip />
        </div>
        <div className="lg:hidden">
          <TimerChip compact />
        </div>
        <div className="flex items-center justify-center lg:justify-between lg:px-1">
          <span className="hidden text-2xs text-fg-muted lg:inline">Local · v1.0</span>
          <IconButton label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onClick={actions.toggleTheme}>
            {theme === 'dark' ? <Sun size={15} aria-hidden /> : <Moon size={15} aria-hidden />}
          </IconButton>
        </div>
      </div>
    </aside>
  );
}

export function MobileHeader({ onOpenPalette }) {
  const { state, actions } = useBench();
  const timer = useFocusTimer();
  const active = timer.status !== 'idle';

  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line bg-canvas px-3 md:hidden">
      <BenchMark className="h-6 w-6" />
      <span className="text-[15px] font-semibold tracking-heading">Bench</span>
      {active && (
        <button
          type="button"
          onClick={() => actions.setView('focus')}
          className="tabular ml-1 inline-flex items-center gap-1.5 rounded-md border border-line px-2 py-0.5 font-mono text-xs text-fg-secondary"
        >
          <span className={`h-1.5 w-1.5 rounded-full ${timer.status === 'running' ? 'bg-accent' : 'bg-fg-muted'}`} />
          {formatClock(timer.remainingMs)}
        </button>
      )}
      <div className="ml-auto flex items-center gap-1">
        <IconButton label="Open command palette" onClick={onOpenPalette}>
          <Command size={16} aria-hidden />
        </IconButton>
        <IconButton label={state.prefs.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onClick={actions.toggleTheme}>
          {state.prefs.theme === 'dark' ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />}
        </IconButton>
      </div>
    </header>
  );
}

export function MobileNav() {
  const { state, actions } = useBench();
  return (
    <nav aria-label="Tools" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-5">
        {navItems.map(({ id, label, icon: Icon }) => {
          const current = state.prefs.view === id;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => actions.setView(id)}
                aria-current={current ? 'page' : undefined}
                className={`flex h-[60px] w-full flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  current ? 'text-fg' : 'text-fg-muted'
                }`}
              >
                <Icon size={18} className={current ? 'text-accent' : ''} aria-hidden />
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
