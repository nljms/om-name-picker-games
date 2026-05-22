import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/Avatar';
import { Confetti } from '@/components/Confetti';
import { NamePanel } from '@/components/NamePanel';
import { StageHeader } from '@/components/StageHeader';
import { useSound } from '@/hooks/useSound';
import { cn } from '@/lib/utils';
import type { PickerProps } from './MagicHat';

const WHEEL_COLORS = [
  '#E04B00', '#0F6D1F', '#3C3C6D', '#A71D1D',
  '#B18E1B', '#145ECB', '#67A353', '#FF5500',
  '#876D1C', '#553041', '#1E6A51', '#FB6A22',
];

function polarToCartesian(cx: number, cy: number, r: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const start = polarToCartesian(cx, cy, r, endDeg);
  const end = polarToCartesian(cx, cy, r, startDeg);
  const large = endDeg - startDeg <= 180 ? 0 : 1;
  return ['M', cx, cy, 'L', start.x, start.y, 'A', r, r, 0, large, 0, end.x, end.y, 'Z'].join(' ');
}

function WheelSVG({ names, rotation }: { names: string[]; rotation: number }) {
  const cx = 240;
  const cy = 240;
  const R = 220;
  const n = Math.max(names.length, 1);
  const seg = 360 / n;
  const studCount = Math.min(n * 2, 48);
  return (
    <svg
      viewBox="0 0 480 480"
      className="block h-full w-full"
      style={{ transform: `rotate(${rotation}deg)`, transformOrigin: '50% 50%' }}
      aria-hidden="true"
    >
      <circle cx={cx} cy={cy} r={R + 8} fill="#080820" />
      {Array.from({ length: studCount }).map((_, i) => {
        const a = (360 / studCount) * i;
        const p = polarToCartesian(cx, cy, R + 4, a);
        return <circle key={i} cx={p.x} cy={p.y} r="3" fill={i % 2 ? '#FFBE41' : '#fff'} />;
      })}
      {names.length === 1 && (
        <circle cx={cx} cy={cy} r={R} fill={WHEEL_COLORS[0]} stroke="#fff" strokeWidth="1.5" />
      )}
      {names.map((name, i) => {
        const startDeg = i * seg;
        const endDeg = (i + 1) * seg;
        const mid = startDeg + seg / 2;
        const color = WHEEL_COLORS[i % WHEEL_COLORS.length];
        const labelR = R * 0.62;
        const lp = polarToCartesian(cx, cy, labelR, mid);
        const display = name.length > 14 ? name.slice(0, 12) + '…' : name;
        const fontSize = n > 18 ? 10 : n > 12 ? 12 : n > 8 ? 14 : 16;
        const flip = mid > 90 && mid < 270;
        const textRotation = flip ? mid + 180 : mid;
        return (
          <g key={name + i}>
            {names.length > 1 && (
              <path d={arcPath(cx, cy, R, startDeg, endDeg)} fill={color} stroke="#fff" strokeWidth="1.5" />
            )}
            <text
              x={lp.x}
              y={lp.y}
              fill="#fff"
              fontWeight="700"
              fontSize={fontSize}
              textAnchor="middle"
              dominantBaseline="middle"
              transform={`rotate(${textRotation} ${lp.x} ${lp.y})`}
              style={{ paintOrder: 'stroke', stroke: 'rgba(0,0,0,0.25)', strokeWidth: 2 }}
            >
              {display}
            </text>
          </g>
        );
      })}
      <circle cx={cx} cy={cy} r="32" fill="#080820" stroke="#fff" strokeWidth="4" />
      <circle cx={cx} cy={cy} r="14" fill="var(--brand)" />
      <circle cx={cx} cy={cy} r="4" fill="#fff" />
    </svg>
  );
}

type Phase = 'idle' | 'spinning' | 'revealed';

export function WheelPicker({
  store, photos, setPhoto, settings, setSettings, anticipation, confettiOn, accent,
}: PickerProps) {
  const { tick, ding, fanfare } = useSound(settings.sound);

  const [rotation, setRotation] = React.useState(0);
  const [phase, setPhase] = React.useState<Phase>('idle');
  const [winner, setWinner] = React.useState<string | null>(null);
  const [isFinal, setIsFinal] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);

  const rafRef = React.useRef<number | null>(null);
  const timers = React.useRef<number[]>([]);
  const pendingRemovalRef = React.useRef<{ name: string; timer: number } | null>(null);
  const rotationRef = React.useRef(0);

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

  const racers = store.remaining;

  const spin = () => {
    if (phase === 'spinning') return;
    if (racers.length === 0) return;

    clearTimers();
    flushPendingRemoval();
    setShowConfetti(false);
    setWinner(null);
    setIsFinal(false);

    const n = racers.length;
    const seg = 360 / n;

    const wIdx = Math.floor(Math.random() * n);
    const winnerName = racers[wIdx];
    const finalDraw = n === 1 && settings.removeWinner;
    setIsFinal(finalDraw);

    const baseEnd = -(wIdx * seg + seg / 2);
    const jitter = (Math.random() - 0.5) * seg * 0.55;
    const spins = (finalDraw ? 7 : 5) + Math.floor(Math.random() * 3);
    const startRot = rotationRef.current;
    let delta = (baseEnd + jitter - startRot) % 360;
    if (delta < 0) delta += 360;
    const targetRot = startRot + spins * 360 + delta;

    const duration = (finalDraw ? 2.2 : 1) * (Math.max(0.6, anticipation) * 1000) + 1200;

    const startT = performance.now();
    const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

    let lastIdx = -1;
    setPhase('spinning');

    const step = (now: number) => {
      const elapsed = now - startT;
      const t = Math.min(1, elapsed / duration);
      const e = easeOutQuart(t);
      const r = startRot + (targetRot - startRot) * e;
      rotationRef.current = r;
      setRotation(r);

      const norm = (((-r) % 360) + 360) % 360;
      const idx = Math.floor(norm / seg) % n;
      if (idx !== lastIdx) {
        lastIdx = idx;
        tick(560 + Math.random() * 100, 0.022, 0.045);
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rotationRef.current = targetRot;
        setRotation(targetRot);
        setWinner(winnerName);
        setPhase('revealed');
        store.recordPick(winnerName);
        if (settings.removeWinner) {
          const name = winnerName;
          const timer = window.setTimeout(() => {
            store.remove(name);
            pendingRemovalRef.current = null;
          }, 1400);
          pendingRemovalRef.current = { name, timer };
        }
        if (confettiOn || finalDraw) {
          setShowConfetti(true);
          timers.current.push(window.setTimeout(() => setShowConfetti(false), finalDraw ? 4500 : 2600));
        }
        if (finalDraw) fanfare();
        else ding();
      }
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
  };

  const finalIncoming = racers.length === 1 && settings.removeWinner;
  const tagText =
    phase === 'spinning' ? '🎡 Spinning…' :
    phase === 'revealed' && isFinal ? 'Last one standing!' :
    phase === 'revealed' ? 'And the winner is…' :
    finalIncoming ? '🥁 Final spin' :
    racers.length === 0 ? 'No names' : 'Give it a spin';
  const subtitle = phase === 'spinning'
    ? 'Click… click… click…'
    : 'Tap the hub (or the Spin button) to set it loose.';

  return (
    <div className="flex h-full w-full">
      <NamePanel
        store={store}
        settings={settings}
        setSettings={setSettings}
        photos={photos}
        setPhoto={setPhoto}
        title="Spin the Wheel"
        subtitle="Carnival-style picker. One slice, one winner."
      />

      <section
        className="relative flex flex-1 flex-col"
        style={{
          background:
            'radial-gradient(circle at 50% 30%, rgba(255,245,230,0.7) 0%, transparent 50%), ' +
            'repeating-radial-gradient(circle at 50% 50%, rgba(255,190,65,0.06) 0 24px, transparent 24px 48px), ' +
            'hsl(var(--background))',
        }}
      >
        <StageHeader
          tag={tagText}
          subtitle={subtitle}
          onReset={reset}
          isFinal={isFinal || finalIncoming}
        />

        <div className="relative flex flex-1 items-center justify-center overflow-hidden p-6">
          {racers.length === 0 && phase !== 'revealed' ? (
            <div className="flex flex-col items-center gap-2 text-muted-foreground">
              <div className="text-4xl">🎡</div>
              <div>No names left. Reset draws to spin again.</div>
            </div>
          ) : racers.length === 0 && winner ? (
            <div className="relative flex flex-col items-center gap-3">
              <div className={cn(
                'flex items-center gap-3 whitespace-nowrap rounded-2xl border-2 bg-background px-6 py-3 shadow-xl animate-card-bounce-in',
                isFinal
                  ? 'border-amber-300 bg-gradient-to-b from-amber-50 to-white animate-reveal-glow'
                  : 'border-[var(--brand)]',
              )}>
                <Avatar
                  name={winner}
                  photo={photos?.[winner]}
                  size={isFinal ? 72 : 56}
                  onPhoto={(url) => setPhoto(winner, url)}
                />
                <div className="flex flex-col">
                  <div className={cn(
                    'text-[11px] font-bold uppercase tracking-wider',
                    isFinal ? 'text-amber-700' : 'text-[var(--brand)]',
                  )}>
                    {isFinal ? '🏆 Last one standing' : '🎉 Winner'}
                  </div>
                  <div className="text-2xl font-bold tracking-tight">{winner}</div>
                  {isFinal && (
                    <div className="text-xs text-amber-700/80">Champion of the standup.</div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="relative flex max-w-full items-center justify-center">
              <div className="pointer-events-none absolute -top-2 left-1/2 z-10 animate-pointer-bob drop-shadow-[0_4px_6px_rgba(8,8,32,0.35)]" style={{ transform: 'translateX(-50%)' }}>
                <svg viewBox="0 0 40 50" width="40" height="50" aria-hidden="true">
                  <path d="M20 48 L4 8 Q20 -2 36 8 Z" fill="var(--brand)" stroke="#080820" strokeWidth="2" />
                  <circle cx="20" cy="14" r="3" fill="#fff" />
                </svg>
              </div>

              <div
                className={cn(
                  'h-[min(72vh,480px)] w-[min(72vh,480px)] max-w-full cursor-pointer rounded-full transition-transform duration-200 ease-out drop-shadow-[0_12px_24px_rgba(8,8,32,0.18)]',
                  phase !== 'spinning' && 'hover:scale-[1.01]',
                  phase === 'spinning' && 'cursor-progress',
                )}
                onClick={() => phase !== 'spinning' && spin()}
                role="button"
                aria-label="Spin the wheel"
                tabIndex={0}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && phase !== 'spinning') {
                    e.preventDefault();
                    spin();
                  }
                }}
              >
                <WheelSVG names={racers} rotation={rotation} />
              </div>

              {winner && phase === 'revealed' && (
                <div
                  className="pointer-events-none absolute left-1/2 -bottom-4 z-20 -translate-x-1/2"
                >
                  <div
                    className={cn(
                      'pointer-events-auto flex items-center gap-3 whitespace-nowrap rounded-2xl border-2 bg-background px-5 py-2 shadow-xl animate-card-bounce-in',
                      isFinal
                        ? 'border-amber-300 bg-gradient-to-b from-amber-50 to-white'
                        : 'border-[var(--brand)]',
                    )}
                  >
                    <Avatar
                      name={winner}
                      photo={photos?.[winner]}
                      size={isFinal ? 56 : 44}
                      onPhoto={(url) => setPhoto(winner, url)}
                    />
                    <div className="flex flex-col">
                      <div className={cn(
                        'text-[11px] font-bold uppercase tracking-wider',
                        isFinal ? 'text-amber-700' : 'text-[var(--brand)]',
                      )}>
                        {isFinal ? '🏆 Last one standing' : '🎉 Winner'}
                      </div>
                      <div className="text-xl font-bold tracking-tight">{winner}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <Confetti active={showConfetti} accent={accent} celebrate={isFinal} />
        </div>

        <footer className="flex items-center justify-center px-6 py-6">
          {racers.length > 0 ? (
            <Button size="xl" onClick={spin} disabled={phase === 'spinning'}>
              {phase === 'spinning' ? 'Spinning…' : phase === 'revealed' ? 'Spin again' : '🎡 Spin'}
            </Button>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <span className="text-muted-foreground">The wheel is empty.</span>
              <Button variant="secondary" onClick={store.clearPicked}>Reset draws</Button>
            </div>
          )}
        </footer>
      </section>
    </div>
  );
}
