import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/Avatar';
import { Confetti } from '@/components/Confetti';
import { NamePanel } from '@/components/NamePanel';
import { useSound } from '@/hooks/useSound';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { RotateCcw } from 'lucide-react';
import type { PickerProps } from './MagicHat';

type Phase = 'idle' | 'gazing' | 'revealed';

type Wisp = { name: string; angle: number; r: number; delay: number };

export function CrystalBallPicker({
  store, photos, setPhoto, settings, setSettings, anticipation, confettiOn, accent,
}: PickerProps) {
  const { tick, ding, fanfare } = useSound(settings.sound);

  const [phase, setPhase] = React.useState<Phase>('idle');
  const [winner, setWinner] = React.useState<string | null>(null);
  const [previewName, setPreviewName] = React.useState<string | null>(null);
  const [isFinal, setIsFinal] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [wisps, setWisps] = React.useState<Wisp[]>([]);

  const timers = React.useRef<number[]>([]);
  const pendingRemovalRef = React.useRef<{ name: string; timer: number } | null>(null);
  const previewRef = React.useRef<string | null>(null);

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

  const racers = store.remaining;

  const gaze = () => {
    if (phase === 'gazing') return;
    if (racers.length === 0) return;

    clearTimers();
    flushPendingRemoval();
    setShowConfetti(false);
    setWinner(null);
    setPreviewName(null);
    previewRef.current = null;
    setIsFinal(false);
    setPhase('gazing');

    const finalDraw = racers.length === 1 && settings.removeWinner;
    setIsFinal(finalDraw);

    const winnerName = racers[Math.floor(Math.random() * racers.length)];

    const wispPool = racers.slice();
    if (!wispPool.includes(winnerName)) wispPool.push(winnerName);
    for (let i = wispPool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [wispPool[i], wispPool[j]] = [wispPool[j], wispPool[i]];
    }
    const wispList: Wisp[] = wispPool.slice(0, Math.min(8, wispPool.length)).map((n, i, arr) => ({
      name: n,
      angle: (360 / arr.length) * i + Math.random() * 20,
      r: 110 + Math.random() * 30,
      delay: i * 0.08,
    }));
    setWisps(wispList);

    const totalMs = (finalDraw ? 1.6 : 1) * Math.max(800, anticipation * 1000);

    const flickerStart = 200;
    const flickerEnd = totalMs - 200;
    const tickEveryStart = 80;
    const tickEveryEnd = 360;
    let elapsed = flickerStart;
    const schedule = () => {
      if (elapsed >= flickerEnd) return;
      const progress = (elapsed - flickerStart) / Math.max(1, flickerEnd - flickerStart);
      const interval = tickEveryStart + (tickEveryEnd - tickEveryStart) * progress;
      timers.current.push(window.setTimeout(() => {
        const last = previewRef.current;
        const pool = racers.length > 1 ? racers.filter((n) => n !== last) : racers;
        const next = pool[Math.floor(Math.random() * pool.length)];
        previewRef.current = next;
        setPreviewName(next);
        tick(620 + Math.random() * 80, 0.02, 0.035);
      }, elapsed));
      elapsed += interval;
      schedule();
    };
    schedule();

    timers.current.push(window.setTimeout(() => {
      previewRef.current = winnerName;
      setPreviewName(winnerName);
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
    }, totalMs));
  };

  const reset = () => {
    clearTimers();
    flushPendingRemoval();
    setPhase('idle');
    setWinner(null);
    setPreviewName(null);
    previewRef.current = null;
    setIsFinal(false);
    setShowConfetti(false);
    setWisps([]);
  };

  const finalIncoming = racers.length === 1 && settings.removeWinner;
  const tagText =
    phase === 'gazing' ? '🔮 The orb whispers…' :
    phase === 'revealed' && isFinal ? 'The last soul revealed' :
    phase === 'revealed' ? 'A name has emerged' :
    finalIncoming ? '🥁 Final divination' :
    racers.length === 0 ? 'The orb is dark' : 'Touch the orb';
  const subtitle = phase === 'gazing'
    ? 'Names swirl through the mist…'
    : 'Click the orb. A name will rise from the mist.';

  return (
    <div className="flex h-full w-full">
      <NamePanel
        store={store}
        settings={settings}
        setSettings={setSettings}
        photos={photos}
        setPhoto={setPhoto}
        title="Crystal Ball"
        subtitle="Touch the orb. The fates will decide."
      />

      <section
        className="relative flex flex-1 flex-col text-white"
        style={{
          background:
            'radial-gradient(ellipse at 50% 30%, rgba(120,80,200,0.22) 0%, transparent 55%), ' +
            'linear-gradient(180deg, #1a1430 0%, #2a1a3a 60%, #100f23 100%)',
        }}
      >
        {/* Custom dark stage header */}
        <header className="flex flex-col gap-2 px-6 pt-6">
          <div className="flex items-center justify-between gap-3">
            <Badge
              variant={isFinal || finalIncoming ? 'gold' : 'outline'}
              className={cn(
                'px-3 py-1 text-xs',
                !isFinal && !finalIncoming && 'border-white/20 bg-white/10 text-amber-200',
              )}
            >
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-current opacity-80" />
              {tagText}
            </Badge>
            <Button variant="ghost" size="sm" onClick={reset} className="gap-1.5 text-white/60 hover:bg-white/10 hover:text-white">
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </Button>
          </div>
          <p className="text-sm text-white/65">{subtitle}</p>
        </header>

        <div className="relative flex flex-1 items-center justify-center overflow-hidden p-8">
          {racers.length === 0 && phase !== 'revealed' ? (
            <div className="flex flex-col items-center gap-2 text-white/70">
              <div className="text-4xl">🔮</div>
              <div>The orb is empty. Reset draws to gaze again.</div>
            </div>
          ) : (
            <div className="relative flex h-[400px] w-[400px] max-w-full items-center justify-center">
              {/* Wisps */}
              <div
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute inset-0 z-[1] transition-opacity duration-300',
                  phase === 'gazing' ? 'opacity-70' : 'opacity-0',
                )}
              >
                {wisps.map((w, i) => (
                  <span
                    key={i}
                    className="absolute left-1/2 top-1/2 origin-[0_0] animate-wisp-drift whitespace-nowrap text-[13px] font-bold"
                    style={{
                      color: 'rgba(255,232,159,0.9)',
                      textShadow: '0 0 8px rgba(255,232,159,0.6)',
                      transform: `rotate(${w.angle}deg) translateY(-${w.r}px) rotate(${-w.angle}deg)`,
                      animationDelay: w.delay + 's',
                    }}
                  >
                    {w.name}
                  </span>
                ))}
              </div>

              {/* Stand */}
              <div
                aria-hidden="true"
                className="absolute left-1/2 z-[1] flex -translate-x-1/2 flex-col items-center"
                style={{ bottom: 20 }}
              >
                <div
                  style={{
                    width: 180,
                    height: 14,
                    background: 'linear-gradient(180deg, #8b6914 0%, #5a4209 60%, #3a2c06 100%)',
                    borderRadius: '50% / 80%',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.5)',
                  }}
                />
                <div
                  style={{
                    width: 24,
                    height: 28,
                    background: 'linear-gradient(90deg, #3a2c06 0%, #5a4209 50%, #3a2c06 100%)',
                    marginTop: -2,
                  }}
                />
                <div
                  style={{
                    width: 220,
                    height: 16,
                    background: 'linear-gradient(180deg, #5a4209 0%, #3a2c06 100%)',
                    borderRadius: 8,
                    boxShadow: '0 6px 16px rgba(0,0,0,0.6)',
                  }}
                />
              </div>

              {/* The Orb */}
              <div
                className={cn(
                  'relative z-[2] mb-9 h-[260px] w-[260px] cursor-pointer transition-transform duration-200',
                  phase !== 'gazing' && 'hover:scale-[1.02]',
                  phase === 'gazing' && 'animate-orb-shake',
                  phase === 'revealed' && !isFinal && 'animate-orb-throb',
                  phase === 'revealed' && isFinal && 'animate-orb-final',
                )}
                onClick={() => phase !== 'gazing' && gaze()}
                role="button"
                aria-label="Gaze into the orb"
                tabIndex={0}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && phase !== 'gazing') {
                    e.preventDefault();
                    gaze();
                  }
                }}
              >
                <div
                  className="absolute inset-0 overflow-hidden rounded-full"
                  style={{
                    background:
                      'radial-gradient(circle at 30% 30%, rgba(255,232,159,0.4) 0%, rgba(150,100,220,0.45) 30%, rgba(60,20,100,0.85) 70%, rgba(20,10,50,0.95) 100%)',
                    boxShadow: isFinal
                      ? '0 0 100px rgba(255,190,65,0.8), 0 0 60px rgba(255,85,0,0.5), 0 12px 24px rgba(0,0,0,0.6), inset 0 0 30px rgba(0,0,0,0.3)'
                      : phase === 'gazing'
                        ? '0 0 80px rgba(255,190,65,0.6), 0 0 40px rgba(150,100,220,0.6), 0 12px 24px rgba(0,0,0,0.6), inset 0 0 40px rgba(0,0,0,0.4)'
                        : '0 0 60px rgba(150,100,220,0.5), 0 12px 24px rgba(0,0,0,0.6), inset 0 0 40px rgba(0,0,0,0.5)',
                  }}
                >
                  <div
                    className={cn(
                      'pointer-events-none absolute inset-0 rounded-full opacity-[0.65]',
                      phase === 'gazing' ? 'animate-mist-drift-a-fast' : 'animate-mist-drift-a',
                    )}
                    style={{
                      mixBlendMode: 'screen',
                      background: 'radial-gradient(circle at 30% 60%, rgba(180,130,230,0.6) 0%, transparent 50%)',
                    }}
                  />
                  <div
                    className={cn(
                      'pointer-events-none absolute inset-0 rounded-full opacity-[0.65]',
                      phase === 'gazing' ? 'animate-mist-drift-b-fast' : 'animate-mist-drift-b',
                    )}
                    style={{
                      mixBlendMode: 'screen',
                      background: 'radial-gradient(circle at 70% 40%, rgba(255,232,159,0.4) 0%, transparent 45%)',
                    }}
                  />
                  <div
                    className={cn(
                      'pointer-events-none absolute inset-0 rounded-full opacity-[0.65]',
                      phase === 'gazing' ? 'animate-mist-drift-c-fast' : 'animate-mist-drift-c',
                    )}
                    style={{
                      mixBlendMode: 'screen',
                      background: 'radial-gradient(circle at 50% 80%, rgba(120,80,200,0.55) 0%, transparent 50%)',
                    }}
                  />
                  {/* Shines */}
                  <div
                    className="pointer-events-none absolute h-10 w-[60px] rounded-full"
                    style={{
                      top: '14%',
                      left: '18%',
                      background: 'radial-gradient(ellipse, rgba(255,255,255,0.85) 0%, transparent 70%)',
                      transform: 'rotate(-25deg)',
                    }}
                  />
                  <div
                    className="pointer-events-none absolute h-[14px] w-[18px] rounded-full opacity-80"
                    style={{
                      top: '32%',
                      left: '28%',
                      background: 'radial-gradient(ellipse, rgba(255,255,255,0.85) 0%, transparent 70%)',
                      transform: 'rotate(-25deg)',
                    }}
                  />
                  {/* Inner name */}
                  <div className="absolute inset-0 z-[3] flex items-center justify-center px-8">
                    {previewName ? (
                      <span
                        key={previewName + phase}
                        className={cn(
                          'max-w-full overflow-hidden text-center font-bold',
                          phase === 'revealed' ? 'animate-orb-final-pop text-3xl' : 'animate-orb-flicker text-2xl opacity-[0.55]',
                          phase === 'revealed' && isFinal ? 'text-amber-200' : 'text-white',
                        )}
                        style={{
                          textShadow:
                            '0 0 12px rgba(255,232,159,0.9), 0 0 24px rgba(255,190,65,0.6), 0 2px 4px rgba(0,0,0,0.6)',
                          overflowWrap: 'anywhere',
                          lineHeight: 1.2,
                        }}
                      >
                        {previewName}
                      </span>
                    ) : (
                      phase === 'idle' && (
                        <span className="text-sm uppercase tracking-[0.12em] text-white/50">Touch&nbsp;me</span>
                      )
                    )}
                  </div>
                </div>
              </div>

              {/* Winner card */}
              {winner && (
                <div
                  className="pointer-events-none absolute left-1/2 -translate-x-1/2"
                  style={{ bottom: -36 }}
                >
                  <div
                    className={cn(
                      'pointer-events-auto flex items-center gap-3 whitespace-nowrap rounded-2xl border-2 px-5 py-2 shadow-xl animate-card-bounce-in',
                      isFinal
                        ? 'border-amber-300 bg-gradient-to-b from-amber-50 to-white'
                        : 'border-amber-400 bg-white/95',
                    )}
                  >
                    <Avatar
                      name={winner}
                      photo={photos?.[winner]}
                      size={isFinal ? 56 : 44}
                      onPhoto={(url) => setPhoto(winner, url)}
                    />
                    <div className="flex flex-col">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                        {isFinal ? '🏆 The final soul' : '🔮 The orb says'}
                      </div>
                      <div className="text-xl font-bold tracking-tight text-foreground">{winner}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <Confetti active={showConfetti} accent={accent} celebrate={isFinal} />
        </div>

        <footer className="flex items-center justify-center border-t border-white/10 px-6 py-6">
          {racers.length > 0 ? (
            <Button size="xl" onClick={gaze} disabled={phase === 'gazing'}>
              {phase === 'gazing' ? 'Gazing…' : phase === 'revealed' ? 'Ask again' : '🔮 Gaze into the orb'}
            </Button>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <span className="text-white/70">The orb has gone quiet.</span>
              <Button variant="secondary" onClick={store.clearPicked}>Reset draws</Button>
            </div>
          )}
        </footer>
      </section>
    </div>
  );
}
