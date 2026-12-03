import { SoundProfile } from './storage';

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Synthesizes crisp mechanical keyboard sounds via Web Audio API.
 */
export function playKeySound(profile: SoundProfile, isSpace = false): void {
  if (profile === 'off') return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Short percussive body oscillator
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  const pitchJitter = 0.94 + Math.random() * 0.12;
  const baseFreq =
    profile === 'thock'
      ? isSpace
        ? 135
        : 185
      : profile === 'tactile'
      ? isSpace
        ? 220
        : 320
      : isSpace
      ? 160
      : 230;

  osc.type = profile === 'tactile' ? 'triangle' : 'sine';
  osc.frequency.setValueAtTime(baseFreq * pitchJitter, now);
  osc.frequency.exponentialRampToValueAtTime(55, now + 0.045);

  const vol = profile === 'soft' ? 0.055 : profile === 'thock' ? 0.11 : 0.085;
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.05);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.055);

  // Crisp keycap click transient (filtered noise burst)
  const bufLen = Math.floor(ctx.sampleRate * 0.014);
  const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufLen; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.28));
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = profile === 'thock' ? 1400 : profile === 'tactile' ? 2800 : 1800;
  filter.Q.value = 1.6;

  const noiseGain = ctx.createGain();
  noiseGain.gain.value = profile === 'soft' ? 0.035 : profile === 'tactile' ? 0.08 : 0.055;

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noise.start(now);
}

export function playErrorSound(profile: SoundProfile): void {
  if (profile === 'off') return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(140, now);
  osc.frequency.exponentialRampToValueAtTime(88, now + 0.09);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.08, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.095);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.1);
}

export function playCompleteChime(profile: SoundProfile): void {
  if (profile === 'off') return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 soft chord arpeggio
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const start = now + idx * 0.055;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.045, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0006, start + 0.34);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.36);
  });
}
