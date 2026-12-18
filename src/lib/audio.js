let audioContext = null;

export function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioContext) audioContext = new AudioContextClass();
  if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  return audioContext;
}

// A soft three-note bell (E5 → B5 → E6) with gentle attack, long decay and a quiet octave overtone.
const chimeNotes = [
  { frequency: 659.25, delay: 0 },
  { frequency: 987.77, delay: 0.16 },
  { frequency: 1318.51, delay: 0.32 },
];

export function playChime(volume = 0.5) {
  const context = getAudioContext();
  if (!context) return false;

  const start = context.currentTime + 0.02;
  const master = context.createGain();
  master.gain.value = Math.min(1, Math.max(0, volume)) * 0.5;
  master.connect(context.destination);

  for (const { frequency, delay } of chimeNotes) {
    for (const [multiplier, level] of [
      [1, 0.6],
      [2, 0.12],
    ]) {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      const noteStart = start + delay;
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency * multiplier;
      envelope.gain.setValueAtTime(0.0001, noteStart);
      envelope.gain.exponentialRampToValueAtTime(level, noteStart + 0.015);
      envelope.gain.exponentialRampToValueAtTime(0.0001, noteStart + 1.8);
      oscillator.connect(envelope).connect(master);
      oscillator.start(noteStart);
      oscillator.stop(noteStart + 1.9);
    }
  }

  setTimeout(() => master.disconnect(), 2600);
  return true;
}
