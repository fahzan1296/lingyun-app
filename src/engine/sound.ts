// Lightweight Web Audio API chess acoustics (zero external audio dependencies)

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) audioCtx = new Ctor();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

if (typeof window !== 'undefined') {
  const unlock = () => {
    const ctx = getCtx();
    if (ctx?.state === 'suspended') void ctx.resume();
  };
  window.addEventListener('pointerdown', unlock, { capture: true, once: true });
  window.addEventListener('keydown', unlock, { capture: true, once: true });
}

export type ChessSoundKind = 'move' | 'capture' | 'check' | 'castle' | 'end';

export function playChessSound(kind: ChessSoundKind, muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;

  const woodClick = (
    delay: number,
    duration: number,
    gainVal: number,
    centerHz: number,
    q: number
  ) => {
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      const decay = Math.pow(1 - i / sampleCount, 2);
      data[i] = (Math.random() * 2 - 1) * decay;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = centerHz;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now + delay);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now + delay);
  };

  const thump = (delay: number, freqStart: number, freqEnd: number, duration: number, gainVal: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freqStart, now + delay);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + delay + duration);
    gain.gain.setValueAtTime(gainVal, now + delay);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + duration + 0.01);
  };

  if (kind === 'move') {
    woodClick(0, 0.035, 0.16, 1150, 1.1);
    thump(0, 145, 72, 0.055, 0.07);
  } else if (kind === 'capture') {
    woodClick(0, 0.05, 0.24, 900, 0.9);
    thump(0, 120, 55, 0.075, 0.12);
    woodClick(0.018, 0.03, 0.09, 1450, 1.4);
  } else if (kind === 'castle') {
    woodClick(0, 0.035, 0.15, 1150, 1.1);
    thump(0, 140, 70, 0.055, 0.07);
    woodClick(0.085, 0.035, 0.14, 1050, 1.2);
    thump(0.085, 130, 68, 0.05, 0.065);
  } else if (kind === 'check') {
    woodClick(0, 0.04, 0.18, 1300, 1.3);
    woodClick(0.11, 0.045, 0.16, 1750, 1.5);
  } else if (kind === 'end') {
    woodClick(0, 0.045, 0.16, 850, 1);
    thump(0, 110, 55, 0.09, 0.09);
    woodClick(0.16, 0.05, 0.1, 600, 0.8);
    thump(0.16, 82, 42, 0.12, 0.07);
  }
}
