import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/Avatar';
import { Confetti } from '@/components/Confetti';
import { NamePanel, type PickerSettings } from '@/components/NamePanel';
import { StageHeader } from '@/components/StageHeader';
import { useSound } from '@/hooks/useSound';
import { cn } from '@/lib/utils';
import type { NameStore } from '@/hooks/useNames';

export interface PickerProps {
  store: NameStore;
  photos: Record<string, string>;
  setPhoto: (name: string, dataUrl: string) => void;
  settings: PickerSettings;
  setSettings: React.Dispatch<React.SetStateAction<PickerSettings>>;
  anticipation: number;
  confettiOn: boolean;
  accent: string;
}

function HatSVG() {
  return (
    <svg viewBox="0 0 260 220" width="260" height="220" aria-hidden="true">
      <defs>
        <linearGradient id="hat-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a1a2e" />
          <stop offset="1" stopColor="#080820" />
        </linearGradient>
      </defs>
      <ellipse cx="130" cy="186" rx="125" ry="14" fill="#080820" />
      <rect x="55" y="42" width="150" height="140" rx="6" fill="url(#hat-body)" />
      <rect x="55" y="148" width="150" height="22" fill="var(--brand)" />
      <rect x="55" y="148" width="150" height="2" fill="rgba(0,0,0,0.25)" />
      <ellipse cx="130" cy="186" rx="125" ry="13" fill="#100f23" />
      <ellipse cx="130" cy="184" rx="125" ry="9" fill="#1a1a2e" />
      <ellipse cx="130" cy="44" rx="75" ry="10" fill="#1a1a2e" />
      <ellipse cx="130" cy="44" rx="75" ry="6" fill="#080820" />
      <rect x="74" y="50" width="6" height="92" rx="3" fill="rgba(255,255,255,0.05)" />
    </svg>
  );
}

function WandSVG() {
  return (
    <svg viewBox="0 0 220 24" width="220" height="24" aria-hidden="true">
      <rect x="20" y="9" width="180" height="6" rx="3" fill="#0F0F1E" />
      <rect x="180" y="6" width="22" height="12" rx="3" fill="#F5F7F7" />
      <rect x="180" y="6" width="22" height="3" fill="rgba(0,0,0,0.12)" />
      <rect x="178" y="3" width="4" height="18" rx="2" fill="#0F0F1E" />
    </svg>
  );
}

function Sparkle({ x, y, on, delay = 0, size = 18 }: { x: number; y: number; on: boolean; delay?: number; size?: number }) {
  return (
    <svg
      className={cn(
        'pointer-events-none absolute opacity-0',
        on && 'animate-sparkle',
      )}
      viewBox="0 0 24 24"
      style={{ left: x, top: y, width: size, height: size, animationDelay: delay + 's' }}
      aria-hidden="true"
    >
      <path d="M12 2 L14 10 L22 12 L14 14 L12 22 L10 14 L2 12 L10 10 Z" fill="var(--brand)" />
    </svg>
  );
}

type Phase = 'idle' | 'drawing' | 'revealed';

export function MagicHatPicker({
  store, photos, setPhoto, settings, setSettings, anticipation, confettiOn, accent,
}: PickerProps) {
  const { tick, ding, fanfare } = useSound(settings.sound);

  const [phase, setPhase] = React.useState<Phase>('idle');
  const [winner, setWinner] = React.useState<string | null>(null);
  const [isFinal, setIsFinal] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const timers = React.useRef<number[]>([]);
  const pendingRemovalRef = React.useRef<{ name: string; timer: number } | null>(null);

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
  React.useEffect(() => () => clearTimers(), []);

  const pick = () => {
    if (phase === 'drawing') return;
    if (store.remaining.length === 0) return;

    clearTimers();
    flushPendingRemoval();
    setShowConfetti(false);
    setWinner(null);
    setIsFinal(false);
    setPhase('drawing');

    const finalDraw = store.remaining.length === 1 && settings.removeWinner;
    const suspenseBase = Math.max(0.4, anticipation);
    const suspense = (finalDraw ? suspenseBase * 1.6 + 0.6 : suspenseBase) * 1000;

    timers.current.push(window.setTimeout(() => tick(720, 0.06, 0.05), 250));
    const tapAt = Math.min(suspense - 200, 500);
    timers.current.push(window.setTimeout(() => {
      tick(520, 0.06, 0.06);
      tick(420, 0.06, 0.06);
    }, tapAt));
    if (finalDraw) {
      const rollStart = Math.max(0, suspense - 700);
      for (let i = 0; i < 14; i++) {
        timers.current.push(window.setTimeout(() => tick(900 + i * 30, 0.018, 0.04), rollStart + i * 50));
      }
    }
    timers.current.push(window.setTimeout(() => {
      const pool = store.remaining;
      const choice = pool[Math.floor(Math.random() * pool.length)];
      setWinner(choice);
      setIsFinal(finalDraw);
      setPhase('revealed');
      store.recordPick(choice);
      if (settings.removeWinner) {
        const name = choice;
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
    }, suspense));
  };

  const reset = () => {
    clearTimers();
    flushPendingRemoval();
    setPhase('idle');
    setWinner(null);
    setIsFinal(false);
    setShowConfetti(false);
  };

  const canPick = store.remaining.length > 0 && phase !== 'drawing';
  const finalIncoming = store.remaining.length === 1 && settings.removeWinner;
  const subtitle = finalIncoming
    ? 'One name left — the grand finale awaits.'
    : `Tap the hat to draw a name${settings.removeWinner ? '. Winners are removed.' : '.'}`;

  return (
    <div className="flex h-full w-full">
      <NamePanel
        store={store}
        settings={settings}
        setSettings={setSettings}
        photos={photos}
        setPhoto={setPhoto}
        title="Magic Hat"
        subtitle="A name from the hat — for your standup."
      />

      <section className="relative flex flex-1 flex-col bg-gradient-to-br from-[var(--brand-soft)] to-background">
        <StageHeader
          tag={isFinal ? 'Last one standing!' : finalIncoming ? '🥁 Final draw' : 'Ready to draw'}
          subtitle={subtitle}
          onReset={reset}
          isFinal={isFinal || finalIncoming}
        />

        <div className="relative flex flex-1 items-center justify-center overflow-hidden">
          <div className="relative">
            <span
              className={cn(
                'absolute -top-12 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-background/90 px-4 py-1.5 text-xs font-medium text-muted-foreground shadow-sm transition-opacity',
                (phase !== 'idle' || !canPick) && 'opacity-0',
              )}
            >
              Tap to draw →
            </span>

            <div className="absolute -bottom-2 left-1/2 h-4 w-52 -translate-x-1/2 rounded-[50%] bg-black/15 blur-md" />

            <div
              className={cn(
                'cursor-pointer outline-none transition-transform',
                phase === 'drawing' && 'animate-hat-shake cursor-default',
              )}
              onClick={() => canPick && pick()}
              role="button"
              aria-label="Draw a name from the hat"
              tabIndex={0}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && canPick) {
                  e.preventDefault();
                  pick();
                }
              }}
            >
              <HatSVG />
            </div>

            <div
              className={cn(
                'pointer-events-none absolute -top-4 -left-36 opacity-0',
                phase === 'drawing' && 'animate-wand-tap',
              )}
            >
              <WandSVG />
            </div>

            <Sparkle x={70} y={60} on={phase === 'revealed'} delay={0.0} />
            <Sparkle x={260} y={80} on={phase === 'revealed'} delay={0.1} size={22} />
            <Sparkle x={40} y={140} on={phase === 'revealed'} delay={0.2} size={14} />
            <Sparkle x={300} y={140} on={phase === 'revealed'} delay={0.15} size={20} />
            <Sparkle x={150} y={20} on={phase === 'revealed'} delay={0.25} />

            {winner && phase === 'revealed' && (
              <div
                className={cn(
                  'absolute left-1/2 top-1/2 z-10 flex min-w-[280px] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2 rounded-2xl border bg-background/95 px-8 py-6 shadow-2xl backdrop-blur animate-reveal-pop',
                  isFinal && 'border-amber-300 bg-gradient-to-br from-amber-50 to-amber-100 shadow-amber-200/60',
                )}
              >
                {isFinal && (
                  <>
                    <svg className="pointer-events-none absolute inset-0 -z-10 h-[400px] w-[400px] -translate-x-[60px] -translate-y-[60px] animate-rays-spin opacity-50" viewBox="0 0 400 400" aria-hidden="true">
                      {Array.from({ length: 12 }).map((_, i) => (
                        <rect key={i} x="198" y="20" width="4" height="80" fill="#FFBE41" opacity="0.55" transform={`rotate(${i * 30} 200 200)`} />
                      ))}
                    </svg>
                    <svg className="absolute -top-8 left-1/2 -translate-x-1/2 animate-crown-bob" viewBox="0 0 64 36" width="56" height="32" aria-hidden="true">
                      <path d="M4 30 L8 8 L20 22 L32 4 L44 22 L56 8 L60 30 Z" fill="#FFBE41" stroke="#B18E1B" strokeWidth="1.5" strokeLinejoin="round" />
                      <circle cx="8" cy="8" r="3" fill="#B18E1B" />
                      <circle cx="32" cy="4" r="3" fill="#B18E1B" />
                      <circle cx="56" cy="8" r="3" fill="#B18E1B" />
                      <rect x="4" y="29" width="56" height="3" fill="#B18E1B" />
                    </svg>
                  </>
                )}
                <Avatar
                  name={winner}
                  photo={photos?.[winner]}
                  size={isFinal ? 92 : 72}
                  onPhoto={(url) => setPhoto(winner, url)}
                />
                <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {isFinal ? '🏆 Last one standing' : "It's…"}
                </div>
                <div className={cn('text-2xl font-bold tracking-tight', isFinal && 'text-amber-700')}>
                  {winner}
                </div>
                {isFinal && (
                  <div className="text-sm text-amber-700/80">You drew everyone. Champion of the standup.</div>
                )}
              </div>
            )}
          </div>

          <Confetti active={showConfetti} accent={accent} celebrate={isFinal} />
        </div>

        <footer className="flex items-center justify-center px-6 py-6">
          {phase !== 'drawing' && store.remaining.length > 0 ? (
            <Button size="xl" onClick={pick}>
              {phase === 'revealed' ? 'Draw another' : 'Draw a name'}
            </Button>
          ) : phase === 'drawing' ? (
            <span className="text-muted-foreground">Drawing…</span>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <span className="text-muted-foreground">All names drawn.</span>
              <Button variant="secondary" onClick={store.clearPicked}>Reset draws</Button>
            </div>
          )}
        </footer>
      </section>
    </div>
  );
}
