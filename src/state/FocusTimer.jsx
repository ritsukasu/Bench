import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getAudioContext, playChime } from '../lib/audio';
import { formatClock } from '../lib/format';
import { durationFor, timerModes } from '../lib/timer';
import { useBench } from './BenchStore';
import { useToast } from './Toasts';

const TimerContext = createContext(null);
const STALE_COMPLETION_MS = 5000;

export function FocusTimerProvider({ children }) {
  const { state, actions } = useBench();
  const toast = useToast();
  const { timer } = state;
  const [now, setNow] = useState(() => Date.now());
  const timerRef = useRef(timer);
  const completing = useRef(false);
  timerRef.current = timer;

  const running = timer.status === 'running';

  useEffect(() => {
    if (!running) {
      completing.current = false;
      return undefined;
    }
    setNow(Date.now());
    const interval = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(interval);
  }, [running]);

  const totalMs = durationFor(timer.mode, timer.settings);
  const remainingMs = running ? Math.max(0, timer.endsAt - now) : timer.remainingMs;

  const advance = useCallback(
    ({ completed, silent = false }) => {
      const current = timerRef.current;
      const { settings } = current;
      const wasFocus = current.mode === 'work';
      const cycleCount = wasFocus && completed ? current.cycleCount + 1 : current.cycleCount;
      const nextMode = wasFocus ? (cycleCount >= settings.sessionsBeforeLongBreak ? 'longBreak' : 'break') : 'work';

      if (wasFocus && completed) actions.recordFocusSession(settings.workMinutes);
      actions.updateTimer({
        mode: nextMode,
        status: 'idle',
        endsAt: null,
        remainingMs: durationFor(nextMode, settings),
        cycleCount: current.mode === 'longBreak' ? 0 : cycleCount,
      });

      if (completed && !silent) {
        if (settings.chime) playChime(settings.volume);
        toast(wasFocus ? `Focus session done — time for a ${nextMode === 'longBreak' ? 'long break' : 'break'}` : 'Break’s over — ready to focus');
      }
    },
    [actions, toast],
  );

  useEffect(() => {
    if (running && remainingMs <= 0 && !completing.current) {
      completing.current = true;
      advance({ completed: true, silent: Date.now() - timer.endsAt > STALE_COMPLETION_MS });
    }
  }, [running, remainingMs, advance, timer.endsAt]);

  useEffect(() => {
    document.title = running ? `${formatClock(remainingMs)} · ${timerModes[timer.mode].short} — Bench` : 'Bench';
  }, [running, remainingMs, timer.mode]);

  const controls = useMemo(
    () => ({
      start: () => {
        if (timerRef.current.settings.chime) getAudioContext();
        actions.updateTimer((t) => (t.status === 'running' ? t : { ...t, status: 'running', endsAt: Date.now() + t.remainingMs }));
      },
      pause: () =>
        actions.updateTimer((t) =>
          t.status !== 'running' ? t : { ...t, status: 'paused', remainingMs: Math.max(1000, t.endsAt - Date.now()), endsAt: null },
        ),
      reset: () => actions.updateTimer((t) => ({ ...t, status: 'idle', endsAt: null, remainingMs: durationFor(t.mode, t.settings) })),
      skip: () => advance({ completed: false }),
      setMode: (mode) =>
        actions.updateTimer((t) => ({ ...t, mode, status: 'idle', endsAt: null, remainingMs: durationFor(mode, t.settings) })),
    }),
    [actions, advance],
  );

  const toggle = useCallback(() => (timerRef.current.status === 'running' ? controls.pause() : controls.start()), [controls]);

  const value = useMemo(
    () => ({
      ...controls,
      toggle,
      mode: timer.mode,
      status: timer.status,
      settings: timer.settings,
      cycleCount: timer.cycleCount,
      remainingMs,
      totalMs,
      progress: totalMs ? 1 - remainingMs / totalMs : 0,
    }),
    [controls, toggle, timer.mode, timer.status, timer.settings, timer.cycleCount, remainingMs, totalMs],
  );

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}

export function useFocusTimer() {
  const context = useContext(TimerContext);
  if (!context) throw new Error('useFocusTimer must be used inside <FocusTimerProvider>.');
  return context;
}
