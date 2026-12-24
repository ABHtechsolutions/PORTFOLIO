/** Optional toy voice: short soft tones made in the browser. Only ever used after the visitor turns sound on. */
let ctx: AudioContext | null = null;
export function babble(who: number, text: string) {
  try {
    ctx ??= new AudioContext(); void ctx.resume(); const base = [330, 210, 270, 380][who] ?? 300, n = Math.min(12, Math.round(text.length / 3.2));
    for (let i = 0; i < n; i++) { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.15; o.type = "triangle"; o.frequency.setValueAtTime(base * (1 + ((text.charCodeAt(i * 3) || 0) % 7) * 0.045), t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.045, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.12); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.14); }
  } catch { /* no audio on this device */ }
}
export const hush = () => { void ctx?.suspend(); };
