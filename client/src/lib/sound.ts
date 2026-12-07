let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playTone(
  freq: number,
  durationMs: number,
  type: OscillatorType = 'sine',
  gainValue = 0.08,
  delayMs = 0,
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const start = ctx.currentTime + delayMs / 1000;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationMs / 1000);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + durationMs / 1000 + 0.02);
}

export const soundFx = {
  click(enabled: boolean) {
    if (!enabled) return;
    playTone(520, 45, 'triangle', 0.05);
  },
  success(enabled: boolean) {
    if (!enabled) return;
    playTone(523.25, 110, 'triangle', 0.07, 0);
    playTone(659.25, 110, 'triangle', 0.07, 90);
    playTone(783.99, 170, 'triangle', 0.08, 180);
  },
  timerEnd(enabled: boolean) {
    if (!enabled) return;
    playTone(440, 140, 'sine', 0.08, 0);
    playTone(554.37, 140, 'sine', 0.08, 150);
    playTone(659.25, 240, 'sine', 0.09, 300);
  },
  gamePoint(enabled: boolean) {
    if (!enabled) return;
    playTone(680, 70, 'square', 0.04, 0);
    playTone(880, 90, 'square', 0.04, 60);
  },
  gameOver(enabled: boolean) {
    if (!enabled) return;
    playTone(320, 140, 'sawtooth', 0.05, 0);
    playTone(220, 220, 'sawtooth', 0.05, 140);
  },
};
