import * as React from 'react';

export function useSound(enabled: boolean) {
  const ctxRef = React.useRef<AudioContext | null>(null);
  const getCtx = () => {
    if (!enabled) return null;
    if (!ctxRef.current) {
      try {
        const Ctor = (window as any).AudioContext || (window as any).webkitAudioContext;
        ctxRef.current = new Ctor();
      } catch { return null; }
    }
    return ctxRef.current;
  };

  const tick = React.useCallback((freq = 660, dur = 0.04, vol = 0.06) => {
    const ctx = getCtx(); if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square';
    o.frequency.value = freq;
    g.gain.value = vol;
    o.connect(g); g.connect(ctx.destination);
    const now = ctx.currentTime;
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.start(now);
    o.stop(now + dur);
  }, [enabled]);

  const ding = React.useCallback(() => {
    const ctx = getCtx(); if (!ctx) return;
    const now = ctx.currentTime;
    [880, 1320, 1760].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, now + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.12, now + i * 0.08 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.5);
      o.connect(g); g.connect(ctx.destination);
      o.start(now + i * 0.08);
      o.stop(now + i * 0.08 + 0.55);
    });
  }, [enabled]);

  const fanfare = React.useCallback(() => {
    const ctx = getCtx(); if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [
      { f: 523.25, t: 0.0 },
      { f: 659.25, t: 0.1 },
      { f: 783.99, t: 0.2 },
      { f: 1046.5, t: 0.32 },
      { f: 1318.5, t: 0.5 },
    ];
    notes.forEach((n, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = i === notes.length - 1 ? 'sawtooth' : 'triangle';
      o.frequency.value = n.f;
      const dur = i === notes.length - 1 ? 0.9 : 0.18;
      g.gain.setValueAtTime(0.0001, now + n.t);
      g.gain.exponentialRampToValueAtTime(0.16, now + n.t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(now + n.t);
      o.stop(now + n.t + dur + 0.05);
    });
  }, [enabled]);

  return { tick, ding, fanfare };
}
