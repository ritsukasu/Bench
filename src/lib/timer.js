export const timerModes = {
  work: { label: 'Focus', short: 'Focus' },
  break: { label: 'Short break', short: 'Break' },
  longBreak: { label: 'Long break', short: 'Long break' },
};

export const defaultTimerSettings = {
  workMinutes: 25,
  breakMinutes: 5,
  longBreakMinutes: 15,
  sessionsBeforeLongBreak: 4,
  chime: true,
  volume: 0.6,
};

export const timerLimits = {
  workMinutes: { min: 1, max: 120 },
  breakMinutes: { min: 1, max: 60 },
  longBreakMinutes: { min: 1, max: 90 },
  sessionsBeforeLongBreak: { min: 2, max: 8 },
};

export function durationFor(mode, settings) {
  const minutes = mode === 'work' ? settings.workMinutes : mode === 'longBreak' ? settings.longBreakMinutes : settings.breakMinutes;
  return minutes * 60_000;
}

export function createTimerState(settings = defaultTimerSettings) {
  return {
    settings,
    mode: 'work',
    status: 'idle',
    endsAt: null,
    remainingMs: durationFor('work', settings),
    cycleCount: 0,
  };
}
