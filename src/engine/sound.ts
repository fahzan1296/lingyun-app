// Lightweight Web Audio API chess acoustics (zero external audio dependencies)

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) audioCtx = new Ctor();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export type ChessSoundKind = 'move' | 'capture' | 'check' | 'castle' | 'end';

export function playChessSound(kind: ChessSoundKind, muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;

  const tone = (
    freqStart: number,
    freqEnd: number,
    duration: number,
    gainVal: number,
    type: OscillatorType = 'triangle',
    delay = 0
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now + delay);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + delay + duration);

    gain.gain.setValueAtTime(0.0001, now + delay);
    gain.gain.linearRampToValueAtTime(gainVal, now + delay + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + duration + 0.01);
  };

  if (kind === 'move') {
    tone(190, 92, 0.065, 0.14, 'triangle');
  } else if (kind === 'capture') {
    tone(320, 105, 0.085, 0.2, 'sawtooth');
    tone(140, 68, 0.07, 0.16, 'triangle', 0.015);
  } else if (kind === 'castle') {
    tone(185, 95, 0.06, 0.13, 'triangle', 0);
    tone(220, 110, 0.06, 0.13, 'triangle', 0.075);
  } else if (kind === 'check') {
    tone(520, 440, 0.12, 0.12, 'sine', 0);
    tone(660, 580, 0.14, 0.1, 'sine', 0.07);
  } else if (kind === 'end') {
    tone(392, 392, 0.16, 0.11, 'sine', 0);
    tone(494, 494, 0.16, 0.11, 'sine', 0.12);
    tone(587, 587, 0.26, 0.12, 'sine', 0.24);
  }
}
