export type SoundKind = 'click' | 'step' | 'correct' | 'nudge' | 'complete';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine'
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + startOffset + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.02);
}

export function playSynthesizedSound(kind: SoundKind, enabled: boolean): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    switch (kind) {
      case 'click':
        playTone(ctx, 520, 0, 0.055, 0.05, 'triangle');
        break;
      case 'step':
        playTone(ctx, 440, 0, 0.08, 0.06, 'sine');
        break;
      case 'correct':
        playTone(ctx, 523.25, 0, 0.11, 0.08, 'triangle');
        playTone(ctx, 659.25, 0.08, 0.16, 0.08, 'triangle');
        break;
      case 'nudge':
        playTone(ctx, 290, 0, 0.13, 0.06, 'sine');
        playTone(ctx, 245, 0.09, 0.16, 0.05, 'sine');
        break;
      case 'complete':
        playTone(ctx, 523.25, 0, 0.12, 0.08, 'triangle');
        playTone(ctx, 659.25, 0.09, 0.12, 0.08, 'triangle');
        playTone(ctx, 783.99, 0.18, 0.14, 0.09, 'triangle');
        playTone(ctx, 1046.5, 0.28, 0.28, 0.09, 'triangle');
        break;
    }
  } catch {
    // Gracefully ignore audio errors on restricted devices
  }
}
