import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/Avatar';
import { Confetti } from '@/components/Confetti';
import { NamePanel } from '@/components/NamePanel';
import { StageHeader } from '@/components/StageHeader';
import { useSound } from '@/hooks/useSound';
import { hashStr } from '@/lib/avatar';
import { cn } from '@/lib/utils';
import type { PickerProps } from './MagicHat';

function DuckSVG({ color = '#FFCC33', beak = '#FF8800', size = 36 }: { color?: string; beak?: string; size?: number }) {
  return (
    <svg viewBox="0 0 44 32" width={size} height={size * (32 / 44)} aria-hidden="true">
      <path d="M2 18 Q6 17 9 18 L8 22 Q4 22 2 20 Z" fill={color} />
      <ellipse cx="18" cy="20" rx="13" ry="8" fill={color} />
      <path d="M10 18 Q18 12 26 18 Q22 22 16 22 Q12 22 10 18 Z" fill="#E8B82F" />
      <circle cx="31" cy="13" r="7" fill={color} />
      <path d="M37 11 L43 12 L43 16 L37 17 Z" fill={beak} />
      <path d="M37 14 L43 14 Z" stroke="#C26425" strokeWidth="0.6" />
      <circle cx="30" cy="11" r="1.6" fill="#080820" />
      <circle cx="30.4" cy="10.6" r="0.5" fill="#fff" />
      <ellipse cx="28" cy="15" rx="1.5" ry="0.8" fill="#FF8888" opacity="0.5" />
    </svg>
  );
}

const DUCK_COLORS = [
  { color: '#FFCC33', beak: '#FF8800' },
  { color: '#FFB6C1', beak: '#FF6699' },
  { color: '#A5D6A7', beak: '#FF8800' },
  { color: '#9FC9FF', beak: '#FF8800' },
  { color: '#E1BEE7', beak: '#FF6699' },
  { color: '#FFCC33', beak: '#FF8800' },
  { color: '#FFD180', beak: '#E04B00' },
  { color: '#80DEEA', beak: '#FF8800' },
  { color: '#F8BBD0', beak: '#FF6699' },
  { color: '#FFCC33', beak: '#FF8800' },
  { color: '#C5E1A5', beak: '#FF8800' },
];

const CHEER_EMOJIS = ['👏', '🔥', '💪', '🎉', '⚡', '🚀', '🦆', '💯'];

type Phase = 'idle' | 'racing' | 'finished';

export function DuckRacePicker({
  store, photos, setPhoto, settings, setSettings, anticipation, confettiOn, accent,
}: PickerProps) {
  const { tick, ding, fanfare } = useSound(settings.sound);

  const [phase, setPhase] = React.useState<Phase>('idle');
  const [winner, setWinner] = React.useState<string | null>(null);
  const [isFinal, setIsFinal] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [cheers, setCheers] = React.useState<Record<string, number>>({});
  const [duckPops, setDuckPops] = React.useState<{ id: number; name: string; emoji: string; dx: number }[]>([]);

  const trackRef = React.useRef<HTMLDivElement>(null);
  const duckRefs = React.useRef<Record<string, HTMLDivElement | null>>({});
  const rafRef = React.useRef<number | null>(null);
  const tickAccRef = React.useRef(0);
  const timers = React.useRef<number[]>([]);
  const boostsRef = React.useRef<Record<string, number>>({});
  const popIdRef = React.useRef(0);
  const pendingRemovalRef = React.useRef<{ name: string; timer: number } | null>(null);

  const racers = store.remaining;

  const flushPendingRemoval = () => {
    const p = pendingRemovalRef.current;
    if (!p) return;
    clearTimeout(p.timer);
    store.remove(p.name);
    pendingRemovalRef.current = null;
  };

  const clearTimers = () => {
    timers.current.forEach((t) => clearTimeout(t));
    timers.current = [];
  };

  React.useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    clearTimers();
  }, []);

  React.useEffect(() => {
    if (phase !== 'racing') {
      Object.values(duckRefs.current).forEach((el) => {
        if (el) el.style.transform = 'translateX(0px)';
      });
    }
  }, [store.names.length, phase]);

  const cheerDuck = (name: string) => {
    if (phase !== 'racing') return;
    if (!racers.includes(name)) return;
    const now = performance.now();
    const cur = boostsRef.current[name] || 0;
    boostsRef.current[name] = Math.max(cur, now) + 200;
    setCheers((c) => ({ ...c, [name]: (c[name] || 0) + 1 }));
    const id = ++popIdRef.current;
    const pop = {
      id,
      name,
      emoji: CHEER_EMOJIS[Math.floor(Math.random() * CHEER_EMOJIS.length)],
      dx: (Math.random() - 0.5) * 36,
    };
    setDuckPops((p) => [...p, pop]);
    setTimeout(() => setDuckPops((p) => p.filter((x) => x.id !== id)), 800);
    tick(680 + Math.random() * 220, 0.022, 0.04);
  };

  const startRace = () => {
    if (phase === 'racing') return;
    if (racers.length === 0) return;

    clearTimers();
    flushPendingRemoval();
    setShowConfetti(false);
    setWinner(null);
    setIsFinal(false);
    setCheers({});
    setDuckPops([]);
    boostsRef.current = {};
    setPhase('racing');

    const winnerName = racers[Math.floor(Math.random() * racers.length)];
    const finalDraw = racers.length === 1 && settings.removeWinner;
    setIsFinal(finalDraw);

    const trackW = (trackRef.current?.offsetWidth ?? 600) - 56;

    const speeds: Record<string, number> = {};
    racers.forEach((n) => { speeds[n] = 0.78 + Math.random() * 0.32; });
    speeds[winnerName] = 1.02 + Math.random() * 0.18;

    const pos: Record<string, number> = {};
    racers.forEach((n) => { pos[n] = 0; });

    const duration = Math.max(1400, anticipation * 1800);
    const baseRate = trackW / duration;

    const startT = performance.now();
    tickAccRef.current = 0;
    let finished = false;
    let lastT = startT;

    const step = (now: number) => {
      const dt = Math.min(40, now - lastT);
      lastT = now;
      const elapsed = now - startT;

      racers.forEach((n) => {
        const jitter = 0.55 + Math.random() * 0.9;
        const t = Math.min(1, elapsed / duration);
        const lateBoost = (n === winnerName && t > 0.55) ? 1.15 + Math.random() * 0.2 : 1;
        const stumble = Math.random() < 0.012 ? 0.2 : 1;
        const boostExpiry = boostsRef.current[n] || 0;
        const cheerBoost = (now < boostExpiry) ? 1.6 : 1;

        pos[n] += baseRate * speeds[n] * jitter * lateBoost * stumble * cheerBoost * dt;
        if (pos[n] > trackW) pos[n] = trackW;

        const el = duckRefs.current[n];
        if (el) el.style.transform = `translateX(${pos[n]}px)`;
      });

      tickAccRef.current += dt;
      if (tickAccRef.current > 180) {
        tickAccRef.current = 0;
        tick(360 + Math.random() * 80, 0.04, 0.04);
      }

      if (pos[winnerName] >= trackW && !finished) {
        finished = true;
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        setPhase('finished');
        setWinner(winnerName);
        store.recordPick(winnerName);
        if (finalDraw) fanfare();
        else ding();
        if (confettiOn || finalDraw) {
          setShowConfetti(true);
          timers.current.push(window.setTimeout(() => setShowConfetti(false), finalDraw ? 4500 : 2600));
        }
        if (settings.removeWinner) {
          const name = winnerName;
          const timer = window.setTimeout(() => {
            store.remove(name);
            pendingRemovalRef.current = null;
          }, 1400);
          pendingRemovalRef.current = { name, timer };
        }
        return;
      }
      if (elapsed > duration * 1.6) {
        finished = true;
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        const leader = racers.reduce((a, b) => (pos[a] > pos[b] ? a : b));
        setPhase('finished');
        setWinner(leader);
        store.recordPick(leader);
        ding();
        return;
      }
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  };

  const reset = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    clearTimers();
    flushPendingRemoval();
    setPhase('idle');
    setWinner(null);
    setIsFinal(false);
    setShowConfetti(false);
    setCheers({});
    setDuckPops([]);
    boostsRef.current = {};
    Object.values(duckRefs.current).forEach((el) => {
      if (el) el.style.transform = 'translateX(0px)';
    });
  };

  const finalIncoming = racers.length === 1 && settings.removeWinner;
  const subtitle = phase === 'racing'
    ? 'Click a duck to cheer them on — boost their speed!'
    : finalIncoming
      ? 'A lonely duck race. Still counts.'
      : 'Send them off. First duck to splash across the line wins.';

  return (
    <div className="flex h-full w-full">
      <NamePanel
        store={store}
        settings={settings}
        setSettings={setSettings}
        photos={photos}
        setPhoto={setPhoto}
        title="Duck Race"
        subtitle="Funniest standup picker. No mallards were harmed."
      />

      <section className="relative flex flex-1 flex-col bg-gradient-to-b from-sky-50 to-sky-100">
        <StageHeader
          tag={phase === 'racing' ? '🦆 Racing…' : isFinal ? 'Last duck standing!' : finalIncoming ? '🥁 Final race' : 'Line them up'}
          subtitle={subtitle}
          onReset={reset}
          isFinal={isFinal || finalIncoming}
        />

        <div className="relative flex flex-1 flex-col gap-2 overflow-hidden px-6 py-4">
          <div ref={trackRef} className="relative flex flex-1 flex-col gap-2 overflow-hidden rounded-2xl border bg-white/40 p-3 shadow-inner backdrop-blur">
            {racers.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 text-muted-foreground">
                <div className="text-4xl">🦆</div>
                <div>No ducks left. Reset draws to race again.</div>
              </div>
            ) : (
              racers.map((name) => {
                const palette = DUCK_COLORS[hashStr(name) % DUCK_COLORS.length];
                const cheerCount = cheers[name] || 0;
                const isBoosted = (boostsRef.current[name] || 0) > performance.now();
                return (
                  <div
                    key={name}
                    onClick={() => cheerDuck(name)}
                    title={phase === 'racing' ? 'Click to cheer!' : undefined}
                    className={cn(
                      'group relative flex items-center gap-3 rounded-xl border bg-white/70 px-3 py-2 transition-all',
                      phase === 'racing' && 'cursor-pointer hover:bg-white hover:shadow-md',
                    )}
                  >
                    <div className="flex w-36 shrink-0 items-center gap-2">
                      <Avatar name={name} photo={photos?.[name]} size={24} />
                      <span className="truncate text-sm font-medium">{name}</span>
                      {phase === 'racing' && cheerCount > 0 && (
                        <span className="ml-auto inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                          👏 {cheerCount}
                        </span>
                      )}
                    </div>
                    <div className="relative flex-1 overflow-hidden rounded-lg bg-gradient-to-r from-sky-200/60 to-sky-300/40 py-2">
                      <div className="absolute right-2 top-0 h-full w-1 bg-gradient-to-b from-red-500 to-red-400" />
                      <div
                        className={cn(
                          'relative inline-block transition-transform',
                          winner === name && 'animate-duck-bob',
                          isBoosted && 'drop-shadow-[0_0_8px_rgba(255,200,50,0.8)]',
                        )}
                        ref={(el) => { duckRefs.current[name] = el; }}
                      >
                        <div className={cn(phase === 'racing' && 'animate-duck-bob')}>
                          <DuckSVG color={palette.color} beak={palette.beak} size={34} />
                        </div>
                        {winner === name && (
                          <div className="absolute -top-5 left-1/2 -translate-x-1/2 text-xl">
                            {isFinal ? '👑' : '🏆'}
                          </div>
                        )}
                        {duckPops.filter((p) => p.name === name).map((p) => (
                          <span
                            key={p.id}
                            className="pointer-events-none absolute -top-2 animate-cheer-pop-up text-lg"
                            style={{ left: `calc(50% + ${p.dx}px)` }}
                          >
                            {p.emoji}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {winner && (
            <div className={cn(
              'flex items-center gap-3 rounded-2xl border bg-background/95 px-5 py-3 shadow-lg',
              isFinal && 'border-amber-300 bg-gradient-to-br from-amber-50 to-amber-100',
            )}>
              <Avatar name={winner} photo={photos?.[winner]} size={isFinal ? 56 : 44} />
              <div className="flex flex-col">
                <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {isFinal ? '🏆 Last duck standing' : '🥇 Winner'}
                </div>
                <div className={cn('text-lg font-bold', isFinal && 'text-amber-700')}>{winner}</div>
                {isFinal && <div className="text-xs text-amber-700/80">You drew the whole pond.</div>}
              </div>
            </div>
          )}

          <Confetti active={showConfetti} accent={accent} celebrate={isFinal} />
        </div>

        <footer className="flex items-center justify-center px-6 py-6">
          {racers.length > 0 ? (
            <Button size="xl" onClick={startRace} disabled={phase === 'racing'}>
              {phase === 'racing' ? 'Racing…' : phase === 'finished' ? 'Race again' : '🦆 Start race'}
            </Button>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <span className="text-muted-foreground">The pond is empty.</span>
              <Button variant="secondary" onClick={store.clearPicked}>Reset draws</Button>
            </div>
          )}
        </footer>
      </section>
    </div>
  );
}
