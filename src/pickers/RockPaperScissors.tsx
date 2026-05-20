import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/Avatar';
import { Confetti } from '@/components/Confetti';
import { NamePanel } from '@/components/NamePanel';
import { StageHeader } from '@/components/StageHeader';
import { Badge } from '@/components/ui/badge';
import { useSound } from '@/hooks/useSound';
import { cn } from '@/lib/utils';
import type { PickerProps } from './MagicHat';

type Throw = 'rock' | 'paper' | 'scissors';
type Phase = 'idle' | 'shaking' | 'revealed';
type Side = 'l' | 'r';

const RPS_EMOJI: Record<Throw, string> = { rock: '✊', paper: '✋', scissors: '✌️' };
const CHEER_EMOJIS = ['👏', '🔥', '💪', '🎉', '⚡', '👀'];

function determine(a: Throw, b: Throw): 'tie' | 'left' | 'right' {
  if (a === b) return 'tie';
  if ((a === 'rock' && b === 'scissors') || (a === 'scissors' && b === 'paper') || (a === 'paper' && b === 'rock')) return 'left';
  return 'right';
}

function Hand({ type, side, shaking, fixed }: { type: Throw; side: 'left' | 'right'; shaking: boolean; fixed: boolean }) {
  return (
    <div
      className={cn(
        'flex h-16 w-16 items-center justify-center text-5xl transition-transform',
        side === 'right' && 'scale-x-[-1]',
        shaking && 'animate-hand-shake',
        fixed && 'scale-110',
      )}
    >
      <span>{RPS_EMOJI[type]}</span>
    </div>
  );
}

export function RPSPicker({
  store, photos, setPhoto, settings, setSettings, anticipation: _ant, confettiOn, accent,
}: PickerProps) {
  const { tick, ding, fanfare } = useSound(settings.sound);

  const [phase, setPhase] = React.useState<Phase>('idle');
  const [duo, setDuo] = React.useState<{ l: string | null; r: string | null }>({ l: null, r: null });
  const [throws, setThrows] = React.useState<{ l: Throw; r: Throw }>({ l: 'rock', r: 'rock' });
  const [loser, setLoser] = React.useState<string | null>(null);
  const [winner, setWinner] = React.useState<string | null>(null);
  const [isTie, setIsTie] = React.useState(false);
  const [tieCount, setTieCount] = React.useState(0);
  const [isFinal, setIsFinal] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [shakeKey, setShakeKey] = React.useState(0);
  const [votes, setVotes] = React.useState<{ l: number; r: number }>({ l: 0, r: 0 });
  const [cheerPops, setCheerPops] = React.useState<{ id: number; side: Side; emoji: string; dx: number }[]>([]);

  const timers = React.useRef<number[]>([]);
  const popIdRef = React.useRef(0);
  const recentLosersRef = React.useRef<Set<string>>(new Set());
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

  const pickPair = () => {
    const pool = store.remaining.filter((n) => !recentLosersRef.current.has(n));
    if (pool.length === 0) return null;
    if (pool.length === 1) return { l: pool[0], r: null as string | null };
    const a = Math.floor(Math.random() * pool.length);
    let b = Math.floor(Math.random() * pool.length);
    while (b === a) b = Math.floor(Math.random() * pool.length);
    return { l: pool[a], r: pool[b] };
  };

  const vote = (side: Side) => {
    if (phase === 'shaking' || phase === 'revealed') return;
    setVotes((v) => ({ ...v, [side]: v[side] + 1 }));
    tick(720 + Math.random() * 200, 0.04, 0.04);
  };

  const cheer = (side: Side) => {
    if (!duo.l || !duo.r) return;
    const id = ++popIdRef.current;
    const pop = {
      id,
      side,
      emoji: CHEER_EMOJIS[Math.floor(Math.random() * CHEER_EMOJIS.length)],
      dx: (Math.random() - 0.5) * 36,
    };
    setCheerPops((arr) => [...arr, pop]);
    setTimeout(() => setCheerPops((arr) => arr.filter((p) => p.id !== id)), 700);
    tick(620 + Math.random() * 240, 0.03, 0.04);
  };

  const playRound = (continuation = false) => {
    clearTimers();
    flushPendingRemoval();
    let pair: { l: string | null; r: string | null } | null;
    if (continuation && duo.l && duo.r) {
      pair = duo;
    } else {
      pair = pickPair();
      setTieCount(0);
    }
    if (!pair) return;

    if (!pair.r) {
      const onlyName = pair.l as string;
      setDuo({ l: onlyName, r: null });
      setLoser(onlyName);
      setWinner(null);
      setIsTie(false);
      setIsFinal(true);
      setPhase('revealed');
      store.recordPick(onlyName);
      if (confettiOn) {
        setShowConfetti(true);
        timers.current.push(window.setTimeout(() => setShowConfetti(false), 4000));
      }
      fanfare();
      if (settings.removeWinner) {
        const name = onlyName;
        const timer = window.setTimeout(() => {
          store.remove(name);
          pendingRemovalRef.current = null;
        }, 1400);
        pendingRemovalRef.current = { name, timer };
      }
      return;
    }

    setDuo(pair);
    setLoser(null);
    setWinner(null);
    setIsTie(false);
    setPhase('shaking');
    setShakeKey((k) => k + 1);
    setThrows({ l: 'rock', r: 'rock' });
    if (!continuation) setVotes({ l: 0, r: 0 });

    const opts: Throw[] = ['rock', 'paper', 'scissors'];
    const leftThrow = opts[Math.floor(Math.random() * 3)];
    const rightThrow = opts[Math.floor(Math.random() * 3)];

    const bob = 280;
    const total = bob * 3;

    [0, bob, bob * 2].forEach((t, i) => {
      timers.current.push(window.setTimeout(() => tick(520 - i * 30, 0.06, 0.05), t + bob * 0.5));
    });

    timers.current.push(window.setTimeout(() => {
      setThrows({ l: leftThrow, r: rightThrow });
      setPhase('revealed');

      const result = determine(leftThrow, rightThrow);
      if (result === 'tie') {
        setIsTie(true);
        setTieCount((c) => c + 1);
        tick(380, 0.08, 0.06);
        tick(380, 0.08, 0.06);
        timers.current.push(window.setTimeout(() => playRound(true), 1100));
      } else {
        const loserName = result === 'left' ? (pair!.r as string) : (pair!.l as string);
        const winnerName = result === 'left' ? (pair!.l as string) : (pair!.r as string);
        setLoser(loserName);
        setWinner(winnerName);
        recentLosersRef.current.add(loserName);
        store.recordPick(loserName);

        const willEmpty = settings.removeWinner && store.remaining.length === 1;
        setIsFinal(willEmpty);

        if (willEmpty) fanfare();
        else ding();

        if (confettiOn || willEmpty) {
          setShowConfetti(true);
          timers.current.push(window.setTimeout(() => setShowConfetti(false), willEmpty ? 4500 : 2400));
        }
        if (settings.removeWinner) {
          const name = loserName;
          const timer = window.setTimeout(() => {
            store.remove(name);
            pendingRemovalRef.current = null;
          }, 1400);
          pendingRemovalRef.current = { name, timer };
        }
      }
    }, total));
  };

  const reset = () => {
    clearTimers();
    flushPendingRemoval();
    setPhase('idle');
    setDuo({ l: null, r: null });
    setLoser(null);
    setWinner(null);
    setIsTie(false);
    setIsFinal(false);
    setShowConfetti(false);
    setTieCount(0);
    setVotes({ l: 0, r: 0 });
    recentLosersRef.current.clear();
  };

  React.useEffect(() => {
    if (store.picked.length === 0) recentLosersRef.current.clear();
  }, [store.picked.length]);

  const remaining = store.remaining;
  const tagText: React.ReactNode = phase === 'shaking'
    ? '🪨 📄 ✂️  Shake!'
    : phase === 'revealed' && isTie
      ? `Tie ×${tieCount} — re-throw`
      : phase === 'revealed' && isFinal
        ? 'Last one standing!'
        : phase === 'revealed'
          ? '🎤 Decided'
          : remaining.length < 2
            ? 'Need 2+ names'
            : 'Pick the unlucky one';

  const renderCard = (side: Side) => {
    const name = side === 'l' ? duo.l : duo.r;
    const otherName = side === 'l' ? duo.r : duo.l;
    const isLoser = name && loser === name;
    const isWinner = name && winner === name;
    const handThrow = side === 'l' ? throws.l : throws.r;
    const vt = side === 'l' ? votes.l : votes.r;
    const totalVotes = votes.l + votes.r;

    return (
      <div
        className={cn(
          'flex flex-1 flex-col items-center gap-3 rounded-2xl border-2 bg-card p-6 shadow-lg transition-all',
          isLoser && 'border-destructive/60 bg-red-50 animate-card-shake',
          isWinner && 'border-[var(--brand)] bg-[var(--brand-soft)] shadow-[var(--brand)]/20',
        )}
      >
        <div className="flex h-24 w-24 items-center justify-center">
          {name ? (
            <Avatar name={name} photo={photos?.[name]} size={88} />
          ) : (
            <div className="flex h-22 w-22 items-center justify-center rounded-full bg-muted text-3xl text-muted-foreground">?</div>
          )}
        </div>
        <div className="text-lg font-bold">{name ?? (otherName ? 'Bye' : '—')}</div>

        <div key={`${side}-${shakeKey}`} className="relative flex h-20 w-20 items-center justify-center">
          {name && <Hand type={handThrow} side={side === 'l' ? 'left' : 'right'} shaking={phase === 'shaking'} fixed={phase === 'revealed'} />}
          {cheerPops.filter((p) => p.side === side).map((p) => (
            <span
              key={p.id}
              className="pointer-events-none absolute -top-2 animate-cheer-pop-up text-xl"
              style={{ left: `calc(50% + ${p.dx}px)` }}
            >
              {p.emoji}
            </span>
          ))}
        </div>

        {name && isWinner && <Badge variant="default">😎 Off the hook</Badge>}
        {name && isLoser && <Badge variant="destructive">🎤 Presents</Badge>}

        {name && phase !== 'revealed' && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => (phase === 'shaking' ? cheer(side) : vote(side))}
            className={cn('gap-1.5', vt > 0 && 'border-[var(--brand)] text-[var(--brand)]')}
          >
            👏 <span className="tabular-nums">{vt}</span>
          </Button>
        )}
        {name && phase === 'revealed' && totalVotes > 0 && (
          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="absolute inset-y-0 left-0 bg-[var(--brand)] transition-all"
              style={{ width: `${(vt / Math.max(1, totalVotes)) * 100}%` }}
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex h-full w-full">
      <NamePanel
        store={store}
        settings={settings}
        setSettings={setSettings}
        photos={photos}
        setPhoto={setPhoto}
        title="Rock Paper Scissors"
        subtitle="Two random people square off. Loser presents."
      />

      <section className="relative flex flex-1 flex-col bg-gradient-to-br from-[var(--brand-soft)] to-background">
        <StageHeader
          tag={tagText}
          subtitle={phase === 'revealed' && !isTie && loser ? (
            <>🎤 <strong>{loser}</strong>{isFinal ? ' presents.' : " you're presenting."}</>
          ) : 'Hit Throw — two random names face off in a single round.'}
          onReset={reset}
          isFinal={isFinal}
        />

        <div className="relative flex flex-1 items-center justify-center gap-6 px-6 py-4">
          {renderCard('l')}

          <div className="flex flex-col items-center gap-2">
            <div className="text-3xl font-extrabold tracking-wider text-muted-foreground">VS</div>
            {phase === 'revealed' && isTie && (
              <div className="text-xs font-semibold text-muted-foreground">It's a tie! Going again…</div>
            )}
            {phase === 'shaking' && (
              <div className="flex flex-col items-center gap-1 text-sm font-bold text-[var(--brand)]">
                {['Rock…', 'Paper…', 'Scissors!'].map((w, i) => (
                  <span key={i} className="opacity-0 animate-in fade-in" style={{ animationDelay: `${i * 0.28}s`, animationDuration: '0.28s', animationFillMode: 'forwards' }}>{w}</span>
                ))}
              </div>
            )}
          </div>

          {renderCard('r')}

          <Confetti active={showConfetti} accent={accent} celebrate={isFinal} />
        </div>

        <footer className="flex items-center justify-center px-6 py-6">
          {remaining.length === 0 ? (
            <div className="flex flex-col items-center gap-2">
              <span className="text-muted-foreground">Everyone's presented.</span>
              <Button variant="secondary" onClick={store.clearPicked}>Reset draws</Button>
            </div>
          ) : remaining.length === 1 ? (
            <Button size="xl" onClick={() => playRound(false)} disabled={phase === 'shaking'}>
              🎤 Solo round — last one in
            </Button>
          ) : (
            <Button size="xl" onClick={() => playRound(isTie)} disabled={phase === 'shaking'}>
              {phase === 'shaking' ? 'Shaking…' : isTie ? '🔁 Rematch — same pair' : phase === 'revealed' ? 'Throw again' : '✊ Throw'}
            </Button>
          )}
        </footer>
      </section>
    </div>
  );
}
