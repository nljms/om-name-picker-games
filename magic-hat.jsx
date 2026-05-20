// magic-hat.jsx — Direction A: top hat + wand reveal.

function HatSVG() {
  // A clean, modern top hat — flat color blocks, no gradient soup.
  return (
    <svg viewBox="0 0 260 220" width="260" height="220" aria-hidden="true">
      <defs>
        <linearGradient id="hat-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a1a2e" />
          <stop offset="1" stopColor="#080820" />
        </linearGradient>
      </defs>
      {/* brim back */}
      <ellipse cx="130" cy="186" rx="125" ry="14" fill="#080820" />
      {/* crown */}
      <rect x="55" y="42" width="150" height="140" rx="6" fill="url(#hat-body)" />
      {/* hatband — accent */}
      <rect x="55" y="148" width="150" height="22" fill="var(--accent)" />
      <rect x="55" y="148" width="150" height="2" fill="rgba(0,0,0,0.25)" />
      {/* brim front */}
      <ellipse cx="130" cy="186" rx="125" ry="13" fill="#100f23" />
      <ellipse cx="130" cy="184" rx="125" ry="9" fill="#1a1a2e" />
      {/* crown top highlight */}
      <ellipse cx="130" cy="44" rx="75" ry="10" fill="#1a1a2e" />
      <ellipse cx="130" cy="44" rx="75" ry="6" fill="#080820" />
      {/* subtle vertical sheen on crown */}
      <rect x="74" y="50" width="6" height="92" rx="3" fill="rgba(255,255,255,0.05)" />
    </svg>
  );
}

function WandSVG() {
  return (
    <svg viewBox="0 0 220 24" width="220" height="24" aria-hidden="true">
      {/* stick */}
      <rect x="20" y="9" width="180" height="6" rx="3" fill="#0F0F1E" />
      {/* tip */}
      <rect x="180" y="6" width="22" height="12" rx="3" fill="#F5F7F7" />
      <rect x="180" y="6" width="22" height="3" fill="rgba(0,0,0,0.12)" />
      <rect x="178" y="3" width="4" height="18" rx="2" fill="#0F0F1E" />
    </svg>
  );
}

function Sparkle({ x, y, on, delay = 0, size = 18 }) {
  return (
    <svg
      className={'sparkle' + (on ? ' is-on' : '')}
      viewBox="0 0 24 24"
      style={{ left: x, top: y, width: size, height: size, animationDelay: delay + 's' }}
      aria-hidden="true"
    >
      <path d="M12 2 L14 10 L22 12 L14 14 L12 22 L10 14 L2 12 L10 10 Z" fill="var(--accent)" />
    </svg>
  );
}

function MagicHatPicker({ store, photos, setPhoto, settings, setSettings, anticipation, confettiOn, accent }) {
  const { tick, ding, fanfare } = useSound(settings.sound);

  const [phase, setPhase] = React.useState('idle'); // idle | drawing | revealed
  const [winner, setWinner] = React.useState(null);
  const [isFinal, setIsFinal] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const timers = React.useRef([]);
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

  const pick = () => {
    if (phase === 'drawing') return;
    if (store.remaining.length === 0) return;

    clearTimers();
    flushPendingRemoval();
    setShowConfetti(false);
    setWinner(null);
    setIsFinal(false);
    setPhase('drawing');

    // EASTER EGG: when this is the final remaining name, give it a
    // longer build-up and a fancier celebration.
    const finalDraw = store.remaining.length === 1 && settings.removeWinner;
    const suspenseBase = Math.max(0.4, anticipation);
    const suspense = (finalDraw ? suspenseBase * 1.6 + 0.6 : suspenseBase) * 1000;

    // 1) wand appears
    timers.current.push(setTimeout(() => tick(720, 0.06, 0.05), 250));
    // 2) tap + shake roughly mid-anticipation
    const tapAt = Math.min(suspense - 200, 500);
    timers.current.push(setTimeout(() => {
      tick(520, 0.06, 0.06);
      tick(420, 0.06, 0.06);
    }, tapAt));
    // On final draw add a drumroll-ish run of ticks during last 600ms
    if (finalDraw) {
      const rollStart = Math.max(0, suspense - 700);
      for (let i = 0; i < 14; i++) {
        timers.current.push(setTimeout(() => tick(900 + i * 30, 0.018, 0.04), rollStart + i * 50));
      }
    }
    // 3) reveal at end of anticipation
    timers.current.push(setTimeout(() => {
      const pool = store.remaining;
      const choice = pool[Math.floor(Math.random() * pool.length)];
      setWinner(choice);
      setIsFinal(finalDraw);
      setPhase('revealed');
      store.recordPick(choice);
      if (settings.removeWinner) {
        const name = choice;
        const timer = setTimeout(() => {
          store.remove(name);
          pendingRemovalRef.current = null;
        }, 1400);
        pendingRemovalRef.current = { name, timer };
      }
      if (confettiOn || finalDraw) {
        setShowConfetti(true);
        timers.current.push(setTimeout(() => setShowConfetti(false), finalDraw ? 4500 : 2600));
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
    ? "One name left — the grand finale awaits."
    : `Tap the hat to draw a name${settings.removeWinner ? '. Winners are removed.' : '.'}`;

  return (
    <div className="picker">
      <aside className="picker__side">
        <NamePanel
          store={store}
          settings={settings}
          setSettings={setSettings}
          photos={photos}
          setPhoto={setPhoto}
          title="Magic Hat"
          subtitle="A name from the hat — for your standup."
        />
      </aside>

      <section className="picker__stage">
        <header className="stage__head">
          <div className="stage__head-row">
            <span className={'tag' + (finalIncoming || isFinal ? ' tag--final' : '')}>
              <span className="tag__dot" />
              {isFinal ? 'Last one standing!' : finalIncoming ? '🥁 Final draw' : 'Ready to draw'}
            </span>
            <button className="btn btn--ghost" onClick={reset}>Reset reveal</button>
          </div>
          <p className="picker__subtitle" style={{ margin: 0 }}>{subtitle}</p>
        </header>

        <div className="hat-stage">
          <div className="hat-scene">
            <span className={'hat-prompt' + (phase !== 'idle' || !canPick ? ' is-hidden' : '')}>
              Tap to draw →
            </span>

            <div className="hat-shadow" />

            <div
              className={
                'hat' +
                (phase === 'drawing' ? ' is-busy is-shaking' : '')
              }
              onClick={() => canPick && pick()}
              role="button"
              aria-label="Draw a name from the hat"
              tabIndex={0}
              onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && canPick) { e.preventDefault(); pick(); } }}
            >
              <HatSVG />
            </div>

            <div className={'wand' + (phase === 'drawing' ? ' is-active is-tapping' : '')}>
              <WandSVG />
            </div>

            {/* Sparkles, scattered around hat brim — fire on reveal */}
            <Sparkle x={70}  y={60}  on={phase === 'revealed'} delay={0.0} />
            <Sparkle x={260} y={80}  on={phase === 'revealed'} delay={0.1} size={22} />
            <Sparkle x={40}  y={140} on={phase === 'revealed'} delay={0.2} size={14} />
            <Sparkle x={300} y={140} on={phase === 'revealed'} delay={0.15} size={20} />
            <Sparkle x={150} y={20}  on={phase === 'revealed'} delay={0.25} />

            {/* Reveal card */}
            {winner && (
              <div className={'reveal' + (phase === 'revealed' ? ' is-out' : '') + (isFinal ? ' reveal--final' : '')}>
                {isFinal && (
                  <>
                    <svg className="reveal__rays" viewBox="0 0 400 400" aria-hidden="true">
                      {Array.from({ length: 12 }).map((_, i) => (
                        <rect
                          key={i}
                          x="198" y="20" width="4" height="80"
                          fill="#FFBE41"
                          opacity="0.55"
                          transform={`rotate(${i * 30} 200 200)`}
                        />
                      ))}
                    </svg>
                    <svg className="reveal__crown" viewBox="0 0 64 36" aria-hidden="true">
                      <path d="M4 30 L8 8 L20 22 L32 4 L44 22 L56 8 L60 30 Z"
                        fill="#FFBE41" stroke="#B18E1B" strokeWidth="1.5" strokeLinejoin="round" />
                      <circle cx="8"  cy="8"  r="3" fill="#B18E1B" />
                      <circle cx="32" cy="4"  r="3" fill="#B18E1B" />
                      <circle cx="56" cy="8"  r="3" fill="#B18E1B" />
                      <rect x="4" y="29" width="56" height="3" fill="#B18E1B" />
                    </svg>
                  </>
                )}
                <div className="reveal__avatar">
                  <Avatar
                    name={winner}
                    photo={photos?.[winner]}
                    size={isFinal ? 92 : 72}
                    onPhoto={(url) => setPhoto(winner, url)}
                  />
                </div>
                <div className="reveal__eyebrow">{isFinal ? '🏆 Last one standing' : "It's…"}</div>
                <div className="reveal__name">{winner}</div>
                {isFinal && (
                  <div className="reveal__sub">You drew everyone. Champion of the standup.</div>
                )}
              </div>
            )}
          </div>

          <Confetti active={showConfetti} accent={accent} celebrate={isFinal} />
        </div>

        <footer className="stage__foot">
          {phase !== 'drawing' && store.remaining.length > 0 ? (
            <button className="btn btn--primary btn--big" onClick={pick}>
              {phase === 'revealed' ? 'Draw another' : 'Draw a name'}
            </button>
          ) : phase === 'drawing' ? (
            <span style={{ color: 'var(--text-subtle)' }}>Drawing…</span>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <span style={{ color: 'var(--text-subtle)' }}>All names drawn.</span>
              <button className="btn btn--secondary" onClick={store.clearPicked}>Reset draws</button>
            </div>
          )}
        </footer>
      </section>
    </div>
  );
}

Object.assign(window, { MagicHatPicker });
