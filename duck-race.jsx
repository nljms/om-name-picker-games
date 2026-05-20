// duck-race.jsx — the funny one. Names race as ducks; first across the line wins.

// hashStr comes from picker-shared.jsx (attached to window).
const hashStr = window.hashStr || function (s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h;
};

function DuckSVG({ color = '#FFCC33', beak = '#FF8800', size = 36 }) {
  return (
    <svg viewBox="0 0 44 32" width={size} height={size * (32/44)} aria-hidden="true">
      {/* tail */}
      <path d="M2 18 Q6 17 9 18 L8 22 Q4 22 2 20 Z" fill={color} />
      {/* body */}
      <ellipse cx="18" cy="20" rx="13" ry="8" fill={color} />
      {/* wing */}
      <path d="M10 18 Q18 12 26 18 Q22 22 16 22 Q12 22 10 18 Z" fill="#E8B82F" />
      {/* head */}
      <circle cx="31" cy="13" r="7" fill={color} />
      {/* beak */}
      <path d="M37 11 L43 12 L43 16 L37 17 Z" fill={beak} />
      <path d="M37 14 L43 14 Z" stroke="#C26425" strokeWidth="0.6" />
      {/* eye */}
      <circle cx="30" cy="11" r="1.6" fill="#080820" />
      <circle cx="30.4" cy="10.6" r="0.5" fill="#fff" />
      {/* cheek blush */}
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

function DuckRacePicker({ store, photos, setPhoto, settings, setSettings, anticipation, confettiOn, accent }) {
  const { tick, ding, fanfare } = useSound(settings.sound);

  const [phase, setPhase] = React.useState('idle'); // idle | racing | finished
  const [winner, setWinner] = React.useState(null);
  const [isFinal, setIsFinal] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [bubbles, setBubbles] = React.useState([]); // per-frame bubble effects
  const [cheers, setCheers] = React.useState({}); // name -> count
  const [duckPops, setDuckPops] = React.useState([]); // cheer emoji pops
  const trackRef = React.useRef(null);
  const duckRefs = React.useRef({});
  const rafRef = React.useRef(null);
  const tickAccRef = React.useRef(0);
  const timers = React.useRef([]);
  const boostsRef = React.useRef({}); // name -> boost expiry timestamp (ms)
  const popIdRef = React.useRef(0);
  const pendingRemovalRef = React.useRef(null);

  const flushPendingRemoval = () => {
    const p = pendingRemovalRef.current;
    if (!p) return;
    clearTimeout(p.timer);
    store.remove(p.name);
    pendingRemovalRef.current = null;
  };
  const CHEER_EMOJIS = ['👏', '🔥', '💪', '🎉', '⚡', '🚀', '🦆', '💯'];

  const cheerDuck = (name) => {
    if (phase !== 'racing') return;
    if (!racers.includes(name)) return;
    // 280ms boost window; rapid clicks stack by extending the window.
    const now = performance.now();
    const cur = boostsRef.current[name] || 0;
    boostsRef.current[name] = Math.max(cur, now) + 200;
    setCheers(c => ({ ...c, [name]: (c[name] || 0) + 1 }));
    const id = ++popIdRef.current;
    const pop = {
      id,
      name,
      emoji: CHEER_EMOJIS[Math.floor(Math.random() * CHEER_EMOJIS.length)],
      dx: (Math.random() - 0.5) * 36,
    };
    setDuckPops(p => [...p, pop]);
    setTimeout(() => setDuckPops(p => p.filter(x => x.id !== id)), 800);
    tick(680 + Math.random() * 220, 0.022, 0.04);
  };

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  React.useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    clearTimers();
  }, []);

  // Reset positions on names change.
  React.useEffect(() => {
    if (phase !== 'racing') {
      Object.values(duckRefs.current).forEach(el => {
        if (el) el.style.transform = 'translateX(0px)';
      });
    }
  }, [store.names.length]);

  // The pool that actually races. Always the unpicked names.
  const racers = store.remaining;

  const startRace = () => {
    if (phase === 'racing') return;
    if (racers.length === 0) return;

    clearTimers();
    flushPendingRemoval();
    setShowConfetti(false);
    setWinner(null);
    setIsFinal(false);
    setBubbles([]);
    setCheers({});
    setDuckPops([]);
    boostsRef.current = {};
    setPhase('racing');

    // Determine winner upfront so "remove winner" semantics still work.
    const winnerName = racers[Math.floor(Math.random() * racers.length)];
    const finalDraw = racers.length === 1 && settings.removeWinner;
    setIsFinal(finalDraw);

    // Track width from the live element (minus duck width so the duck's
    // nose hits the finish line, not its tail).
    const trackW = (trackRef.current?.offsetWidth ?? 600) - 56;

    // Per-duck base speed factor. Winner gets a small edge so they tend
    // to finish first; everyone else gets random variance so the race
    // still feels suspenseful (not a foregone conclusion).
    const speeds = {};
    racers.forEach(n => { speeds[n] = 0.78 + Math.random() * 0.32; });
    speeds[winnerName] = 1.02 + Math.random() * 0.18;

    // Position map (px along track)
    const pos = {};
    racers.forEach(n => { pos[n] = 0; });

    // Duration scales with anticipation slider (1.4s..4.8s).
    const duration = Math.max(1400, anticipation * 1800);
    // baseRate: px/ms to cross trackW in `duration` at speed 1.
    const baseRate = trackW / duration;

    const startT = performance.now();
    tickAccRef.current = 0;
    let finished = false;

    const step = (now) => {
      const dt = Math.min(40, now - (step.last ?? now));
      step.last = now;
      const elapsed = now - startT;
      const t = Math.min(1, elapsed / duration);

      let leader = racers[0];
      let leaderPos = -1;

      racers.forEach((n) => {
        // Random per-frame jitter so the race feels chaotic.
        const jitter = 0.55 + Math.random() * 0.9;
        // Late-stage boost for the predetermined winner.
        const lateBoost = (n === winnerName && t > 0.55) ? 1.15 + Math.random() * 0.2 : 1;
        // Random "stumble" — small chance of slowing dramatically.
        const stumble = Math.random() < 0.012 ? 0.2 : 1;
        // Audience cheer boost — +60% while the boost window is active.
        const boostExpiry = boostsRef.current[n] || 0;
        const cheerBoost = (now < boostExpiry) ? 1.6 : 1;

        pos[n] += baseRate * speeds[n] * jitter * lateBoost * stumble * cheerBoost * dt;
        if (pos[n] > trackW) pos[n] = trackW;

        const el = duckRefs.current[n];
        if (el) el.style.transform = `translateX(${pos[n]}px)`;

        if (pos[n] > leaderPos) { leaderPos = pos[n]; leader = n; }
      });

      // Quacks / splashes — tick periodically.
      tickAccRef.current += dt;
      if (tickAccRef.current > 180) {
        tickAccRef.current = 0;
        tick(360 + Math.random() * 80, 0.04, 0.04);
      }

      // Force a re-render every ~120ms so leader board updates.
      step.frame = (step.frame || 0) + 1;
      if (step.frame % 8 === 0) {
        // Trigger re-render by updating bubbles (also adds water spray).
        const sprays = racers.slice(0, 3).map((n) => ({
          id: Math.random(),
          x: pos[n] + 8,
          y: racers.indexOf(n) * 44 + 28,
        }));
        setBubbles(sprays);
      }

      // Race ends when the winner crosses the line.
      if (pos[winnerName] >= trackW && !finished) {
        finished = true;
        cancelAnimationFrame(rafRef.current);
        // Lock winner & schedule the celebration.
        setPhase('finished');
        setWinner(winnerName);
        store.recordPick(winnerName);
        if (finalDraw) fanfare();
        else ding();
        if (confettiOn || finalDraw) {
          setShowConfetti(true);
          timers.current.push(setTimeout(() => setShowConfetti(false), finalDraw ? 4500 : 2600));
        }
        if (settings.removeWinner) {
          const name = winnerName;
          const timer = setTimeout(() => {
            store.remove(name);
            pendingRemovalRef.current = null;
          }, 1400);
          pendingRemovalRef.current = { name, timer };
        }
        return;
      }
      // Safety: never race past 1.6× duration.
      if (elapsed > duration * 1.6) {
        finished = true;
        cancelAnimationFrame(rafRef.current);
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
    setBubbles([]);
    setCheers({});
    setDuckPops([]);
    boostsRef.current = {};
    Object.values(duckRefs.current).forEach(el => {
      if (el) el.style.transform = 'translateX(0px)';
    });
  };

  const finalIncoming = racers.length === 1 && settings.removeWinner;
  const subtitle = phase === 'racing'
    ? 'Quack quack — they\'re off!'
    : finalIncoming
      ? 'A lonely duck race. Still counts.'
      : 'Send them off. First duck to splash across the line wins.';

  return (
    <div className="picker">
      <aside className="picker__side">
        <NamePanel
          store={store}
          settings={settings}
          setSettings={setSettings}
          photos={photos}
          setPhoto={setPhoto}
          title="Duck Race"
          subtitle="Funniest standup picker. No mallards were harmed."
        />
      </aside>

      <section className="picker__stage picker__stage--pond">
        <header className="stage__head">
          <div className="stage__head-row">
            <span className={'tag' + (finalIncoming || isFinal ? ' tag--final' : '')}>
              <span className="tag__dot" />
              {phase === 'racing' ? '🦆 Racing…' : isFinal ? 'Last duck standing!' : finalIncoming ? '🥁 Final race' : 'Line them up'}
            </span>
            <button className="btn btn--ghost" onClick={reset}>Reset</button>
          </div>
          <p className="picker__subtitle" style={{ margin: 0 }}>
            {phase === 'racing'
              ? 'Click a duck to cheer them on — boost their speed!'
              : subtitle}
          </p>
        </header>

        <div className="race">
          <div className="race__board" ref={trackRef}>
            {racers.length === 0 ? (
              <div className="empty" style={{ position: 'static' }}>
                <div className="empty__icon">🦆</div>
                <div>No ducks left. Reset draws to race again.</div>
              </div>
            ) : (
              racers.map((name, i) => {
                const palette = DUCK_COLORS[hashStr(name) % DUCK_COLORS.length];
                const cheerCount = cheers[name] || 0;
                return (
                  <div
                    className={'lane' + (phase === 'racing' ? ' lane--cheerable' : '')}
                    key={name}
                    onClick={() => cheerDuck(name)}
                    title={phase === 'racing' ? 'Click to cheer!' : undefined}
                  >
                    <div className="lane__label">
                      <Avatar name={name} photo={photos?.[name]} size={24} />
                      <span className="lane__name">{name}</span>
                      {phase === 'racing' && cheerCount > 0 && (
                        <span className="lane__cheers">👏 {cheerCount}</span>
                      )}
                    </div>
                    <div className="lane__track">
                      <div className="lane__water" />
                      <div className="lane__finish" />
                      <div
                        className={'duck-wrap' + (phase === 'racing' ? ' is-racing' : '') + (winner === name ? ' is-winner' : '') + ((boostsRef.current[name] || 0) > performance.now() ? ' is-boosted' : '')}
                        ref={el => { duckRefs.current[name] = el; }}
                      >
                        <div className="duck-bob">
                          <DuckSVG color={palette.color} beak={palette.beak} size={34} />
                        </div>
                        {winner === name && <div className="duck-crown">{isFinal ? '👑' : '🏆'}</div>}
                        {duckPops.filter(p => p.name === name).map(p => (
                          <span key={p.id} className="duck-pop" style={{ left: `calc(50% + ${p.dx}px)` }}>{p.emoji}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            {/* Bubble sprays behind ducks */}
            {phase === 'racing' && bubbles.map(b => (
              <span key={b.id} className="bubble" style={{ left: b.x, top: b.y }} />
            ))}
          </div>

          {/* Winner banner */}
          {winner && (
            <div className={'race-winner' + (isFinal ? ' race-winner--final' : '')}>
              <Avatar name={winner} photo={photos?.[winner]} size={isFinal ? 72 : 56} />
              <div className="race-winner__text">
                <div className="race-winner__eyebrow">
                  {isFinal ? '🏆 Last duck standing' : '🥇 Winner'}
                </div>
                <div className="race-winner__name">{winner}</div>
                {isFinal && <div className="race-winner__sub">You drew the whole pond.</div>}
              </div>
            </div>
          )}

          <Confetti active={showConfetti} accent={accent} celebrate={isFinal} />
        </div>

        <footer className="stage__foot">
          {racers.length > 0 ? (
            <button
              className="btn btn--primary btn--big"
              onClick={startRace}
              disabled={phase === 'racing'}
            >
              {phase === 'racing' ? 'Racing…' : phase === 'finished' ? 'Race again' : '🦆 Start race'}
            </button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <span style={{ color: 'var(--text-subtle)' }}>The pond is empty.</span>
              <button className="btn btn--secondary" onClick={store.clearPicked}>Reset draws</button>
            </div>
          )}
        </footer>
      </section>
    </div>
  );
}

Object.assign(window, { DuckRacePicker });
