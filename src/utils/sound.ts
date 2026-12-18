let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  durationMs: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delayMs = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const startTime = ctx.currentTime + delayMs / 1000;
  const endTime = startTime + durationMs / 1000;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, startTime);

  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, endTime);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(endTime + 0.02);
}

export function playTapSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(520, 45, 'triangle', 0.05);
}

export function playRevealSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(440, 70, 'sine', 0.06, 0);
  playTone(587.33, 90, 'sine', 0.06, 65);
}

export function playCaptainSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(392, 90, 'triangle', 0.07, 0);
  playTone(523.25, 110, 'triangle', 0.07, 90);
  playTone(659.25, 160, 'triangle', 0.08, 190);
}

export function playCorrectSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 100, 'sine', 0.08, 0);
  playTone(659.25, 100, 'sine', 0.08, 90);
  playTone(783.99, 180, 'sine', 0.09, 180);
}

export function playWrongSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(260, 120, 'triangle', 0.07, 0);
  playTone(210, 180, 'triangle', 0.07, 110);
}

export function playLotteryTickSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(620, 32, 'triangle', 0.04);
}

export function playEliminatedSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(240, 120, 'triangle', 0.08, 0);
  playTone(190, 140, 'triangle', 0.08, 110);
  playTone(145, 220, 'triangle', 0.08, 230);
}

export function playWinnerSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 110, 'triangle', 0.08, 0);
  playTone(659.25, 110, 'triangle', 0.08, 100);
  playTone(783.99, 120, 'triangle', 0.08, 200);
  playTone(1046.5, 260, 'triangle', 0.09, 310);
}

export function triggerHaptic(enabled: boolean, pattern: number | number[] = 18): void {
  if (!enabled) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore vibration errors on unsupported browsers
    }
  }
}
