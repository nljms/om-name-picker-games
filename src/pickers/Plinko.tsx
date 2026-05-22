import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/Avatar';
import { Confetti } from '@/components/Confetti';
import { NamePanel } from '@/components/NamePanel';
import { StageHeader } from '@/components/StageHeader';
import { useSound } from '@/hooks/useSound';
import { cn } from '@/lib/utils';
import type { PickerProps } from './MagicHat';

const PLINKO_MAX_SLOTS = 11;

const BOARD_W = 560;
const BOARD_H = 420;
const PEG_TOP = 40;
const PEG_BOT = 340;
const BALL_R = 12;

function pickContestants(names: string[], max: number) {
  const arr = names.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.slice(0, Math.min(max, arr.length));
}

function makePath(slots: number) {
  const rows = slots - 1;
  const target = Math.floor(Math.random() * slots);
  const seq = Array(target).fill(1).concat(Array(rows - target).fill(-1));
  for (let i = seq.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [seq[i], seq[j]] = [seq[j], seq[i]];
  }
  return { target, seq };
}

type Phase = 'idle' | 'dropping' | 'revealed';

export function PlinkoPicker({
  store, photos, setPhoto, settings, setSettings, anticipation, confettiOn, accent,
}: PickerProps) {
  const { tick, ding, fanfare } = useSound(settings.sound);

  const [phase, setPhase] = React.useState<Phase>('idle');
  const [contestants, setContestants] = React.useState<string[]>([]);
  const [winner, setWinner] = React.useState<string | null>(null);
  const [winnerSlot, setWinnerSlot] = React.useState(-1);
  const [isFinal, setIsFinal] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [ballPos, setBallPos] = React.useState({ x: BOARD_W / 2, y: 8 });
  const [hitPegs, setHitPegs] = React.useState<Set<string>>(new Set());

  const rafRef = React.useRef<number | null>(null);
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

  React.useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    clearTimers();
  }, []);

  const racers = store.remaining;
  const labelArr =
    phase !== 'idle' && contestants.length > 0
      ? contestants
      : racers.slice(0, PLINKO_MAX_SLOTS);
  const numSlots = labelArr.length;
  const rows = Math.max(0, numSlots - 1);

  const colW = numSlots > 1 ? (BOARD_W - 80) / (numSlots - 1) : BOARD_W;
  const startX = BOARD_W / 2;
  const rowH = rows > 0 ? (PEG_BOT - PEG_TOP) / Math.max(rows, 1) : 0;

  const pegs: { x: number; y: number; key: string }[] = [];
  for (let r = 0; r < rows; r++) {
    const count = r + 1;
    const rowY = PEG_TOP + r * rowH;
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * colW;
      pegs.push({ x: startX + offset, y: rowY, key: `${r}-${i}` });
    }
  }
  const slotXs: number[] = [];
  for (let s = 0; s < numSlots; s++) {
    const offset = (s - (numSlots - 1) / 2) * colW;
    slotXs.push(startX + offset);
  }

  const drop = () => {
    if (phase === 'dropping') return;
    if (racers.length === 0) return;

    clearTimers();
    flushPendingRemoval();
    setShowConfetti(false);
    setWinner(null);
    setWinnerSlot(-1);
    setIsFinal(false);
    setHitPegs(new Set());

    const round = pickContestants(racers, PLINKO_MAX_SLOTS);
    setContestants(round);

    const roundRows = round.length - 1;
    const roundColW = round.length > 1 ? (BOARD_W - 80) / (round.length - 1) : BOARD_W;
    const roundRowH = roundRows > 0 ? (PEG_BOT - PEG_TOP) / Math.max(roundRows, 1) : 0;
    const roundSlotXs: number[] = [];
    for (let s = 0; s < round.length; s++) {
      const offset = (s - (round.length - 1) / 2) * roundColW;
      roundSlotXs.push(startX + offset);
    }
    const roundPegs: { x: number; y: number; key: string }[] = [];
    for (let r = 0; r < roundRows; r++) {
      const count = r + 1;
      const rowY = PEG_TOP + r * roundRowH;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * roundColW;
        roundPegs.push({ x: startX + offset, y: rowY, key: `${r}-${i}` });
      }
    }

    const { target, seq } = makePath(round.length);
    const winnerName = round[target];
    const finalDraw = racers.length === 1 && settings.removeWinner;
    setIsFinal(finalDraw);

    const wps: { x: number; y: number; isHit?: boolean }[] = [{ x: startX, y: 8 }];
    let curX = startX;
    for (let r = 0; r < roundRows; r++) {
      const rowY = PEG_TOP + r * roundRowH;
      wps.push({ x: curX, y: rowY - BALL_R, isHit: true });
      curX += (seq[r] || 0) * (roundColW / 2);
      wps.push({ x: curX, y: rowY + BALL_R * 0.5 });
    }
    wps.push({ x: roundSlotXs[target], y: BOARD_H - 60 });
    wps.push({ x: roundSlotXs[target], y: BOARD_H - 38 });

    const totalDur = Math.max(1400, anticipation * 1100) + (finalDraw ? 800 : 0);
    const segCount = wps.length - 1;
    const segDurs: number[] = [];
    for (let i = 0; i < segCount; i++) {
      segDurs.push(i === segCount - 1 ? 1.6 : 1);
    }
    const totalW = segDurs.reduce((a, b) => a + b, 0);
    const segMs = segDurs.map((w) => (w / totalW) * totalDur);

    let segIdx = 0;
    let segStart = performance.now();
    setPhase('dropping');

    const step = (now: number) => {
      const elapsed = now - segStart;
      const dur = segMs[segIdx];
      const t = Math.min(1, elapsed / dur);
      const a = wps[segIdx];
      const b = wps[segIdx + 1];
      const ease = b.isHit
        ? 1 - Math.pow(1 - t, 2)
        : t * t * (3 - 2 * t);
      const x = a.x + (b.x - a.x) * ease;
      let y = a.y + (b.y - a.y) * ease;
      if (!b.isHit && segIdx > 0) {
        y -= Math.sin(t * Math.PI) * 4;
      }
      setBallPos({ x, y });

      if (t >= 1) {
        if (b.isHit) {
          const peg = roundPegs.reduce<{ p: { x: number; y: number; key: string }; d: number } | null>((best, p) => {
            const d = Math.hypot(p.x - b.x, p.y - b.y);
            return !best || d < best.d ? { p, d } : best;
          }, null);
          if (peg && peg.d < 24) {
            setHitPegs((prev) => {
              const next = new Set(prev);
              next.add(peg.p.key);
              return next;
            });
          }
          tick(420 + Math.random() * 280, 0.035, 0.05);
        }
        segIdx++;
        segStart = now;
        if (segIdx >= segCount) {
          setBallPos({ x: b.x, y: b.y });
          setWinner(winnerName);
          setWinnerSlot(target);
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
          return;
        }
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
    setWinnerSlot(-1);
    setIsFinal(false);
    setShowConfetti(false);
    setHitPegs(new Set());
    setBallPos({ x: BOARD_W / 2, y: 8 });
    setContestants([]);
  };

  const finalIncoming = racers.length === 1 && settings.removeWinner;
  const subtitle =
    phase === 'dropping' ? 'Bouncy bouncy…' :
    finalIncoming ? 'Last one in — slot guaranteed.' :
    racers.length > PLINKO_MAX_SLOTS ? `Showing ${PLINKO_MAX_SLOTS} random contestants per drop.` :
    'Drop the ball. Whichever slot it lands in wins.';

  const tagText =
    phase === 'dropping' ? '🎯 Dropping…' :
    phase === 'revealed' && isFinal ? 'Last one standing!' :
    phase === 'revealed' ? 'Bullseye!' :
    finalIncoming ? '🥁 Final drop' :
    racers.length === 0 ? 'No names' : 'Drop the ball';

  return (
    <div className="flex h-full w-full">
      <NamePanel
        store={store}
        settings={settings}
        setSettings={setSettings}
        photos={photos}
        setPhoto={setPhoto}
        title="Plinko Drop"
        subtitle="Newton-approved. Ball goes plink plink plink."
      />

      <section className="relative flex flex-1 flex-col bg-gradient-to-b from-[var(--brand-soft)] to-background">
        <StageHeader tag={tagText} subtitle={subtitle} onReset={reset} isFinal={isFinal || finalIncoming} />

        <div className="relative flex flex-1 flex-col items-center justify-center gap-3 overflow-hidden p-6">
          {racers.length === 0 && phase !== 'revealed' ? (
            <div className="flex flex-col items-center gap-2 text-muted-foreground">
              <div className="text-4xl">🎯</div>
              <div>Pegboard's empty. Reset draws to play again.</div>
            </div>
          ) : (
            <div
              className="relative max-w-full flex-none overflow-hidden rounded-xl shadow-2xl"
              style={{
                width: BOARD_W,
                height: BOARD_H,
                background: 'linear-gradient(180deg, #261c2e 0%, #1a1430 100%)',
                boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.04), 0 16px 36px rgba(8,8,32,0.25)',
              }}
            >
              {/* Side rails */}
              <div
                className="absolute left-0 top-0 z-[1] w-1.5"
                style={{
                  bottom: 60,
                  background: 'linear-gradient(180deg, #FFBE41 0%, #E04B00 100%)',
                  boxShadow: '0 0 8px rgba(255,190,65,0.4)',
                }}
              />
              <div
                className="absolute right-0 top-0 z-[1] w-1.5"
                style={{
                  bottom: 60,
                  background: 'linear-gradient(180deg, #FFBE41 0%, #E04B00 100%)',
                  boxShadow: '0 0 8px rgba(255,190,65,0.4)',
                }}
              />

              {/* Chute */}
              <div
                className="absolute top-0 z-[2] h-[22px] w-10 rounded-b-lg border-t-2"
                style={{
                  left: startX - 20,
                  background: 'var(--brand)',
                  borderTopColor: '#FFBE41',
                }}
              />

              {/* Pegs */}
              {pegs.map((p) => (
                <span
                  key={p.key}
                  className={cn(
                    'absolute z-[2] block h-2.5 w-2.5 rounded-full',
                    hitPegs.has(p.key) && 'animate-peg-hit',
                  )}
                  style={{
                    left: p.x,
                    top: p.y,
                    transform: 'translate(-50%, -50%)',
                    background: hitPegs.has(p.key)
                      ? 'radial-gradient(circle at 30% 30%, #FFE89F, #FFBE41)'
                      : 'radial-gradient(circle at 30% 30%, #ffffff, #C3C8D6)',
                    boxShadow: hitPegs.has(p.key)
                      ? '0 0 8px rgba(255,190,65,0.7), 0 1px 2px rgba(0,0,0,0.6)'
                      : '0 1px 2px rgba(0,0,0,0.6), 0 0 0 1px rgba(0,0,0,0.4)',
                  }}
                />
              ))}

              {/* Ball */}
              <span
                className="pointer-events-none absolute z-[5] block h-6 w-6 rounded-full"
                style={{
                  left: ballPos.x - BALL_R,
                  top: ballPos.y - BALL_R,
                  background:
                    'radial-gradient(circle at 32% 32%, #FFFFFF 0%, var(--brand-bright) 45%, var(--brand-hover) 100%)',
                  boxShadow: '0 0 0 1px rgba(0,0,0,0.25), 0 2px 6px rgba(0,0,0,0.5)',
                }}
              />

              {/* Slots */}
              <div className="absolute bottom-0 left-0 right-0 h-[60px]">
                {Array.from({ length: numSlots }).map((_, i) => {
                  const x = slotXs[i] - colW / 2 + 2;
                  const name = labelArr[i] || '—';
                  const display = name.length > 10 ? name.slice(0, 9) + '…' : name;
                  const isWinSlot = winnerSlot === i;
                  return (
                    <div
                      key={i}
                      className={cn(
                        'absolute bottom-0 flex items-center justify-center overflow-hidden border-l border-r border-t-2 text-center text-[11px] font-bold text-white transition-all',
                        isWinSlot && 'animate-slot-win',
                        isFinal && isWinSlot && 'animate-reveal-glow',
                      )}
                      style={{
                        left: x,
                        width: colW - 4,
                        height: 56,
                        background: isWinSlot
                          ? isFinal
                            ? 'linear-gradient(180deg, #FFBE41 0%, #B18E1B 100%)'
                            : 'linear-gradient(180deg, var(--brand-bright) 0%, var(--brand) 100%)'
                          : 'linear-gradient(180deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.12) 100%)',
                        borderTopColor: isWinSlot ? (isFinal ? '#fff' : '#FFE89F') : '#FFBE41',
                        borderLeftColor: 'rgba(255,255,255,0.16)',
                        borderRightColor: 'rgba(0,0,0,0.3)',
                        boxShadow: isWinSlot ? '0 0 16px rgba(255,85,0,0.5)' : undefined,
                      }}
                    >
                      <span className="block w-full overflow-hidden text-ellipsis whitespace-nowrap px-1 py-1" title={name}>
                        {display}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {winner && (
            <div
              className={cn(
                'flex items-center gap-3 rounded-2xl border-2 bg-background px-5 py-2 shadow-lg animate-card-bounce-in',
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
                <div
                  className={cn(
                    'text-[11px] font-bold uppercase tracking-wider',
                    isFinal ? 'text-amber-700' : 'text-[var(--brand)]',
                  )}
                >
                  {isFinal ? '🏆 Last one standing' : '🎯 Slot winner'}
                </div>
                <div className="text-xl font-bold tracking-tight">{winner}</div>
              </div>
            </div>
          )}

          <Confetti active={showConfetti} accent={accent} celebrate={isFinal} />
        </div>

        <footer className="flex items-center justify-center px-6 py-6">
          {racers.length > 0 ? (
            <Button size="xl" onClick={drop} disabled={phase === 'dropping'}>
              {phase === 'dropping' ? 'Dropping…' : phase === 'revealed' ? 'Drop again' : '🎯 Drop the ball'}
            </Button>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <span className="text-muted-foreground">The board is empty.</span>
              <Button variant="secondary" onClick={store.clearPicked}>Reset draws</Button>
            </div>
          )}
        </footer>
      </section>
    </div>
  );
}
