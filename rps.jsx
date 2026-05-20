// rps.jsx — Rock Paper Scissors face-off. Two random names; loser presents.

function rpsDetermine(a, b) {
  if (a === b) return 'tie';
  if (
    (a === 'rock' && b === 'scissors') ||
    (a === 'scissors' && b === 'paper') ||
    (a === 'paper' && b === 'rock')
  ) return 'left';
  return 'right';
}

const RPS_EMOJI = { rock: '✊', paper: '✋', scissors: '✌️' };
const RPS_LABEL = { rock: 'Rock', paper: 'Paper', scissors: 'Scissors' };

function Hand({ type, side, shaking, fixed }) {
  // Side flips the right-hand horizontally so they face each other.
  return (
    <div className={'rps-hand rps-hand--' + side + (shaking ? ' is-shaking' : '') + (fixed ? ' is-fixed' : '')}>
      <span className="rps-hand__emoji">{RPS_EMOJI[type]}</span>
    </div>
  );
}

function RPSPicker({ store, photos, setPhoto, settings, setSettings, anticipation, confettiOn, accent }) {
  const { tick, ding, fanfare } = useSound(settings.sound);

  const [phase, setPhase] = React.useState('idle'); // idle | shaking | revealed
  const [duo, setDuo] = React.useState({ l: null, r: null });
  const [throws, setThrows] = React.useState({ l: 'rock', r: 'rock' });
  const [loser, setLoser] = React.useState(null);
  const [winner, setWinner] = React.useState(null);
  const [isTie, setIsTie] = React.useState(false);
  const [tieCount, setTieCount] = React.useState(0);
  const [isFinal, setIsFinal] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [shakeKey, setShakeKey] = React.useState(0);
  const [votes, setVotes] = React.useState({ l: 0, r: 0 });
  const [cheerPops, setCheerPops] = React.useState([]);
  const timers = React.useRef([]);
  const popIdRef = React.useRef(0);
  // Guard: explicitly track names we've just locked in as losers, so even
  // if React state propagation lags, pickPair will skip them.
  const recentLosersRef = React.useRef(new Set());
  // Pending loser-removal that should survive (flush, not cancel) when the
  // next round starts. clearTimers() blows away the cancellable ones.
  const pendingRemovalRef = React.useRef(null);

  const flushPendingRemoval = () => {
    const p = pendingRemovalRef.current;
    if (!p) return;
    clearTimeout(p.timer);
    store.remove(p.name);
    pendingRemovalRef.current = null;
  };

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  React.useEffect(() => () => clearTimers(), []);

  const pickPair = () => {
    // Belt-and-suspenders: filter out names that just lost, in case the
    // setState for picked hasn't propagated by the time the user smashes
    // Throw again.
    const pool = store.remaining.filter(n => !recentLosersRef.current.has(n));
    if (pool.length === 0) return null;
    if (pool.length === 1) return { l: pool[0], r: null };
    const a = Math.floor(Math.random() * pool.length);
    let b = Math.floor(Math.random() * pool.length);
    while (b === a) b = Math.floor(Math.random() * pool.length);
    return { l: pool[a], r: pool[b] };
  };

  // Audience voting (pre-throw) + cheering (during shake)
  const vote = (side) => {
    if (phase === 'shaking' || phase === 'revealed') return; // open only between rounds
    setVotes(v => ({ ...v, [side]: v[side] + 1 }));
    tick(720 + Math.random() * 200, 0.04, 0.04);
  };
  const cheer = (side) => {
    if (!duo.l || !duo.r) return;
    const id = ++popIdRef.current;
    const emojis = ['👏', '🔥', '💪', '🎉', '⚡', '👀'];
    const pop = {
      id,
      side,
      emoji: emojis[Math.floor(Math.random() * emojis.length)],
      dx: (Math.random() - 0.5) * 36,
    };
    setCheerPops(arr => [...arr, pop]);
    setTimeout(() => setCheerPops(arr => arr.filter(p => p.id !== id)), 700);
    tick(620 + Math.random() * 240, 0.03, 0.04);
  };

  const playRound = (continuation = false) => {
    clearTimers();
    flushPendingRemoval();
    let pair;
    if (continuation && duo.l && duo.r) {
      pair = duo;
    } else {
      pair = pickPair();
      setTieCount(0);
    }
    if (!pair) return;

    // Solo branch — only one name left; they're the presenter by default.
    if (!pair.r) {
      const onlyName = pair.l;
      setDuo({ l: onlyName, r: null });
      setLoser(onlyName);
      setWinner(null);
      setIsTie(false);
      setIsFinal(true);
      setPhase('revealed');
      store.recordPick(onlyName);
      if (confettiOn) {
        setShowConfetti(true);
        timers.current.push(setTimeout(() => setShowConfetti(false), 4000));
      }
      fanfare();
      if (settings.removeWinner) {
        const name = onlyName;
        const timer = setTimeout(() => {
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
    setShakeKey(k => k + 1);
    setThrows({ l: 'rock', r: 'rock' });
    // Fresh round → reset votes if this isn't a tie continuation.
    if (!continuation) setVotes({ l: 0, r: 0 });

    // Pre-compute throws.
    const opts = ['rock', 'paper', 'scissors'];
    const leftThrow = opts[Math.floor(Math.random() * 3)];
    const rightThrow = opts[Math.floor(Math.random() * 3)];

    // Shake duration tied loosely to suspense slider (3 bobs).
    const bob = 280;
    const total = bob * 3;

    // Tick sounds on each downbeat — "rock... paper... scissors..."
    [0, bob, bob * 2].forEach((t, i) => {
      timers.current.push(setTimeout(() => tick(520 - i * 30, 0.06, 0.05), t + bob * 0.5));
    });

    // Reveal at the end of the third bob.
    timers.current.push(setTimeout(() => {
      setThrows({ l: leftThrow, r: rightThrow });
      setPhase('revealed');

      const result = rpsDetermine(leftThrow, rightThrow);
      if (result === 'tie') {
        setIsTie(true);
        setTieCount(c => c + 1);
        tick(380, 0.08, 0.06);
        tick(380, 0.08, 0.06);
        // Auto re-throw.
        timers.current.push(setTimeout(() => playRound(true), 1100));
      } else {
        const loserName = result === 'left' ? pair.r : pair.l;
        const winnerName = result === 'left' ? pair.l : pair.r;
        setLoser(loserName);
        setWinner(winnerName);
        // Lock the loser out of pickPair immediately, before React schedules
        // the picked state update.
        recentLosersRef.current.add(loserName);
        store.recordPick(loserName);

        // Easter egg if this round leaves the pool empty.
        const willEmpty = settings.removeWinner && store.remaining.length === 1;
        setIsFinal(willEmpty);

        if (willEmpty) fanfare();
        else ding();

        if (confettiOn || willEmpty) {
          setShowConfetti(true);
          timers.current.push(setTimeout(() => setShowConfetti(false), willEmpty ? 4500 : 2400));
        }
        if (settings.removeWinner) {
          const name = loserName;
          const timer = setTimeout(() => {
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

  // When the user manually clears the picked list, also wipe the lock-out
  // set so everyone is eligible again.
  React.useEffect(() => {
    if (store.picked.length === 0) recentLosersRef.current.clear();
  }, [store.picked.length]);

  const remaining = store.remaining;
  const enoughToPlay = remaining.length >= 2;
  const tagText = phase === 'shaking'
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

  return (
    <div className="picker">
      <aside className="picker__side">
        <NamePanel
          store={store}
          settings={settings}
          setSettings={setSettings}
          photos={photos}
          setPhoto={setPhoto}
          title="Rock Paper Scissors"
          subtitle="Two random people square off. Loser presents."
        />
      </aside>

      <section className="picker__stage picker__stage--rps">
        <header className="stage__head">
          <div className="stage__head-row">
            <span className={'tag' + (isFinal ? ' tag--final' : '')}>
              <span className="tag__dot" />
              {tagText}
            </span>
            <button className="btn btn--ghost" onClick={reset}>Reset</button>
          </div>
          <p className="picker__subtitle" style={{ margin: 0 }}>
            {phase === 'revealed' && !isTie && loser
              ? <>🎤 <strong>{loser}</strong>{isFinal ? ' presents.' : ' you\'re presenting.'}</>
              : 'Hit Throw — two random names face off in a single round.'}
          </p>
        </header>

        <div className="rps">
          {/* LEFT */}
          <div className={
            'rps__card' +
            (duo.l && loser === duo.l ? ' rps__card--loser' : '') +
            (duo.l && winner === duo.l ? ' rps__card--winner' : '')
          }>
            <div className="rps__slot">
              {duo.l ? (
                <Avatar name={duo.l} photo={photos?.[duo.l]} size={88} />
              ) : (
                <div className="rps__slot-empty">?</div>
              )}
            </div>
            <div className="rps__name">{duo.l ?? '—'}</div>
            <div className="rps__hand-wrap" key={'l-' + shakeKey}>
              {duo.l && (
                <Hand
                  type={throws.l}
                  side="left"
                  shaking={phase === 'shaking'}
                  fixed={phase === 'revealed'}
                />
              )}
              {cheerPops.filter(p => p.side === 'l').map(p => (
                <span key={p.id} className="cheer-pop" style={{ left: `calc(50% + ${p.dx}px)` }}>{p.emoji}</span>
              ))}
            </div>
            {duo.l && winner === duo.l && <div className="rps__verdict rps__verdict--win">😎 Off the hook</div>}
            {duo.l && loser === duo.l && <div className="rps__verdict rps__verdict--lose">🎤 Presents</div>}
            {/* Audience controls */}
            {duo.l && phase !== 'revealed' && (
              <button
                className={'rps__cheer' + (votes.l > 0 ? ' has-votes' : '')}
                onClick={() => (phase === 'shaking' ? cheer('l') : vote('l'))}
                title={phase === 'shaking' ? 'Cheer!' : 'Vote'}
              >
                👏 <span className="rps__cheer-count">{votes.l}</span>
              </button>
            )}
            {duo.l && phase === 'revealed' && votes.l + votes.r > 0 && (
              <div className="rps__vote-result">
                <div
                  className="rps__vote-bar"
                  style={{ width: ((votes.l / Math.max(1, votes.l + votes.r)) * 100) + '%' }}
                />
                <span className="rps__vote-label">👏 {votes.l}</span>
              </div>
            )}
          </div>

          {/* VS */}
          <div className="rps__vs">
            <div className="rps__vs-text">VS</div>
            {phase === 'revealed' && isTie && (
              <div className="rps__tie">It's a tie! Going again…</div>
            )}
            {phase === 'shaking' && (
              <div className="rps__countdown">
                {['Rock…', 'Paper…', 'Scissors!'].map((w, i) => (
                  <span key={i} className="rps__count" style={{ animationDelay: (i * 0.28) + 's' }}>{w}</span>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT */}
          <div className={
            'rps__card' +
            (duo.r && loser === duo.r ? ' rps__card--loser' : '') +
            (duo.r && winner === duo.r ? ' rps__card--winner' : '')
          }>
            <div className="rps__slot">
              {duo.r ? (
                <Avatar name={duo.r} photo={photos?.[duo.r]} size={88} />
              ) : (
                <div className="rps__slot-empty">?</div>
              )}
            </div>
            <div className="rps__name">{duo.r ?? (duo.l ? 'Bye' : '—')}</div>
            <div className="rps__hand-wrap" key={'r-' + shakeKey}>
              {duo.r && (
                <Hand
                  type={throws.r}
                  side="right"
                  shaking={phase === 'shaking'}
                  fixed={phase === 'revealed'}
                />
              )}
              {cheerPops.filter(p => p.side === 'r').map(p => (
                <span key={p.id} className="cheer-pop" style={{ left: `calc(50% + ${p.dx}px)` }}>{p.emoji}</span>
              ))}
            </div>
            {duo.r && winner === duo.r && <div className="rps__verdict rps__verdict--win">😎 Off the hook</div>}
            {duo.r && loser === duo.r && <div className="rps__verdict rps__verdict--lose">🎤 Presents</div>}
            {duo.r && phase !== 'revealed' && (
              <button
                className={'rps__cheer' + (votes.r > 0 ? ' has-votes' : '')}
                onClick={() => (phase === 'shaking' ? cheer('r') : vote('r'))}
                title={phase === 'shaking' ? 'Cheer!' : 'Vote'}
              >
                👏 <span className="rps__cheer-count">{votes.r}</span>
              </button>
            )}
            {duo.r && phase === 'revealed' && votes.l + votes.r > 0 && (
              <div className="rps__vote-result">
                <div
                  className="rps__vote-bar"
                  style={{ width: ((votes.r / Math.max(1, votes.l + votes.r)) * 100) + '%' }}
                />
                <span className="rps__vote-label">👏 {votes.r}</span>
              </div>
            )}
          </div>

          <Confetti active={showConfetti} accent={accent} celebrate={isFinal} />
        </div>

        <footer className="stage__foot">
          {remaining.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <span style={{ color: 'var(--text-subtle)' }}>Everyone's presented.</span>
              <button className="btn btn--secondary" onClick={store.clearPicked}>Reset draws</button>
            </div>
          ) : remaining.length === 1 ? (
            <button
              className="btn btn--primary btn--big"
              onClick={() => playRound(false)}
              disabled={phase === 'shaking'}
            >🎤 Solo round — last one in</button>
          ) : (
            <button
              className="btn btn--primary btn--big"
              onClick={() => playRound(isTie)}
              disabled={phase === 'shaking'}
            >
              {phase === 'shaking'
                ? 'Shaking…'
                : isTie
                  ? '🔁 Rematch — same pair'
                  : phase === 'revealed'
                    ? 'Throw again'
                    : '✊ Throw'}
            </button>
          )}
        </footer>
      </section>
    </div>
  );
}

Object.assign(window, { RPSPicker });
