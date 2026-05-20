// picker-shared.jsx — name list, history, sound, presets.

const PRESETS = {
  "Team standup": [
    "Alex Morgan",
    "Riley Chen",
    "Jordan Patel",
    "Sam Rivera",
    "Taylor Brooks",
    "Casey Nguyen",
    "Avery Johnson",
    "Quinn Davies",
    "Morgan Lee",
    "Skylar Thomas",
    "Reese Anderson"
  ],
  "Classroom": [
    "Avery", "Brooke", "Cleo", "Dev", "Eden", "Finn",
    "Gigi", "Harvey", "Indie", "Jaz", "Koa", "Luna",
    "Mads", "Nico", "Oli", "Poppy"
  ],
  "Giveaway": [
    "@bird.dev", "@mae", "@tom_w", "@harlow", "@quinn.85",
    "@ros", "@sam.k", "@ty", "@val"
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
// Avatars — colored circle w/ initials, generated per-name. Optional photo
// override stored in localStorage as a data URL.
// ─────────────────────────────────────────────────────────────────────────────
const AVATAR_PALETTE = [
  '#E04B00', '#0F6D1F', '#3C3C6D', '#A71D1D', '#B18E1B',
  '#145ECB', '#67A353', '#876D1C', '#5B688C', '#FB6A22',
  '#1E6A51', '#553041', '#876D1C', '#0F6D1F'
];

function hashStr(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h;
}
function avatarColor(name) {
  return AVATAR_PALETTE[hashStr(name) % AVATAR_PALETTE.length];
}
function initialsFor(name) {
  const cleaned = (name || '').replace(/^@/, '').trim();
  if (!cleaned) return '?';
  const parts = cleaned.split(/[\s._-]+/).filter(Boolean);
  if (parts.length === 1) {
    const word = parts[0];
    return (word[0] + (word[1] || '')).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const PHOTO_KEY = 'name-picker-photos-v1';
function loadPhotos() {
  try { return JSON.parse(localStorage.getItem(PHOTO_KEY) || '{}'); } catch { return {}; }
}
function savePhotos(p) {
  try { localStorage.setItem(PHOTO_KEY, JSON.stringify(p)); } catch {}
}

function usePhotos() {
  const [photos, setPhotos] = React.useState(loadPhotos);
  const setPhoto = (name, dataUrl) => {
    setPhotos(p => {
      const next = { ...p, [name]: dataUrl };
      savePhotos(next);
      return next;
    });
  };
  const clearPhoto = (name) => {
    setPhotos(p => {
      const next = { ...p };
      delete next[name];
      savePhotos(next);
      return next;
    });
  };
  return { photos, setPhoto, clearPhoto };
}

function readImageFile(file, max = 256) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) return reject(new Error('not-image'));
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Square-crop center + downscale to max×max as JPEG data URL.
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        const c = document.createElement('canvas');
        c.width = max; c.height = max;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, sx, sy, side, side, 0, 0, max, max);
        resolve(c.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function Avatar({ name, photo, size = 28, ring = false, onClick, onPhoto, draggable = false, title }) {
  const inputRef = React.useRef(null);
  const [hover, setHover] = React.useState(false);

  const handleFile = async (file) => {
    try {
      const url = await readImageFile(file);
      onPhoto && onPhoto(url);
    } catch (e) { /* ignore */ }
  };
  const onDrop = (e) => {
    e.preventDefault();
    setHover(false);
    if (!onPhoto) return;
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };
  const onClickAvatar = () => {
    if (onClick) return onClick();
    if (onPhoto && inputRef.current) inputRef.current.click();
  };

  const style = {
    width: size,
    height: size,
    fontSize: Math.max(10, Math.round(size * 0.38)),
    background: avatarColor(name),
    boxShadow: ring ? `0 0 0 3px var(--background-card), 0 0 0 5px var(--accent)` : undefined,
  };

  return (
    <div
      className={'avatar' + (onPhoto ? ' avatar--interactive' : '') + (hover ? ' avatar--hover' : '')}
      style={style}
      onClick={onPhoto || onClick ? onClickAvatar : undefined}
      onDragOver={onPhoto ? (e) => { e.preventDefault(); setHover(true); } : undefined}
      onDragLeave={onPhoto ? () => setHover(false) : undefined}
      onDrop={onPhoto ? onDrop : undefined}
      title={title || (onPhoto ? 'Click or drop image to set photo' : undefined)}
      role={onPhoto || onClick ? 'button' : undefined}
      tabIndex={onPhoto || onClick ? 0 : undefined}
    >
      {photo ? (
        <img src={photo} alt="" draggable={false} />
      ) : (
        <span>{initialsFor(name)}</span>
      )}
      {onPhoto && (
        <>
          <span className="avatar__cam" aria-hidden="true">
            <svg viewBox="0 0 16 16" width="10" height="10" fill="currentColor"><path d="M5.5 2.5a1 1 0 0 0-.85.47L4.07 4H2.5A1.5 1.5 0 0 0 1 5.5v7A1.5 1.5 0 0 0 2.5 14h11A1.5 1.5 0 0 0 15 12.5v-7A1.5 1.5 0 0 0 13.5 4h-1.57l-.58-1.03A1 1 0 0 0 10.5 2.5h-5Zm2.5 3.7a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z"/></svg>
          </span>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }}
          />
        </>
      )}
    </div>
  );
}

function useNames(initial) {
  const [names, setNames] = React.useState(initial);
  const [picked, setPicked] = React.useState([]); // [{name, ts}]

  const remaining = React.useMemo(
    () => names.filter(n => !picked.some(p => p.name === n)),
    [names, picked]
  );

  const add = (name) => {
    const v = (name || "").trim();
    if (!v) return;
    setNames(arr => arr.includes(v) ? arr : [...arr, v]);
  };
  const addMany = (text) => {
    const parts = (text || "")
      .split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
    setNames(arr => {
      const seen = new Set(arr);
      const out = [...arr];
      for (const p of parts) if (!seen.has(p)) { seen.add(p); out.push(p); }
      return out;
    });
  };
  const remove = (name) => {
    setNames(arr => arr.filter(n => n !== name));
    setPicked(arr => arr.filter(p => p.name !== name));
  };
  const clearPicked = () => setPicked([]);
  const reset = (next) => {
    setNames(next ?? initial);
    setPicked([]);
  };
  const recordPick = (name) => {
    setPicked(arr => [{ name, ts: Date.now() }, ...arr]);
  };

  return { names, picked, remaining, add, addMany, remove, clearPicked, reset, recordPick };
}

// ─────────────────────────────────────────────────────────────────────────────
// Sound — tiny Web Audio beeps, no assets. Off by default if muted.
// ─────────────────────────────────────────────────────────────────────────────
function useSound(enabled) {
  const ctxRef = React.useRef(null);
  const getCtx = () => {
    if (!enabled) return null;
    if (!ctxRef.current) {
      try { ctxRef.current = new (window.AudioContext || window.webkitAudioContext)(); }
      catch { return null; }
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
    // Major-chord arpeggio + sustained top note. Triumphant but short.
    const notes = [
      { f: 523.25, t: 0.00 }, // C5
      { f: 659.25, t: 0.10 }, // E5
      { f: 783.99, t: 0.20 }, // G5
      { f: 1046.5, t: 0.32 }, // C6
      { f: 1318.5, t: 0.50 }, // E6 (sustained)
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

// ─────────────────────────────────────────────────────────────────────────────
// Confetti — divs raining down.
// ─────────────────────────────────────────────────────────────────────────────
function Confetti({ active, count = 60, accent = '#E04B00', celebrate = false }) {
  const goldColors = ['#FFD700', '#FFBE41', '#B18E1B', '#FF5500', '#E04B00', '#FFFFFF'];
  const normalColors = [accent, '#FFB996', '#0F6D1F', '#3C3C6D', '#FFBE41', '#080820'];
  const colors = celebrate ? goldColors : normalColors;
  const n = celebrate ? count * 2.5 : count;
  const pieces = React.useMemo(() => {
    if (!active) return [];
    return Array.from({ length: n }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * (celebrate ? 0.6 : 0.25),
      dur: (celebrate ? 2.2 : 1.6) + Math.random() * 1.6,
      cx: (Math.random() - 0.5) * (celebrate ? 360 : 240),
      cy: 380 + Math.random() * (celebrate ? 240 : 120),
      color: colors[i % colors.length],
      w: 6 + Math.random() * (celebrate ? 10 : 6),
      h: 10 + Math.random() * (celebrate ? 14 : 10),
    }));
  }, [active, n, accent, celebrate]);
  if (!active) return null;
  return (
    <div className="confetti">
      {pieces.map(p => (
        <span
          key={p.id}
          className="confetti__piece"
          style={{
            left: p.left + '%',
            width: p.w,
            height: p.h,
            background: p.color,
            animationDuration: p.dur + 's',
            animationDelay: p.delay + 's',
            '--cx': p.cx + 'px',
            '--cy': p.cy + 'px',
          }}
        />
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// NamePanel — left side: list, add, paste, remove-winner, history.
// ─────────────────────────────────────────────────────────────────────────────
function NamePanel({ store, settings, setSettings, photos, setPhoto, clearPhoto, title, subtitle }) {
  const [draft, setDraft] = React.useState('');
  const [pasteOpen, setPasteOpen] = React.useState(false);
  const [pasteText, setPasteText] = React.useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    store.add(draft);
    setDraft('');
  };

  return (
    <>
      <div className="picker__brand">
        <span className="picker__brand-dot" />
        <span>Ordermentum · Standup</span>
      </div>

      <div>
        <h2 className="picker__title">{title}</h2>
        <p className="picker__subtitle">{subtitle}</p>
      </div>

      <div className="names">
        <div className="names__head">
          <span className="names__label">Names</span>
          <span className="names__count">
            {store.remaining.length} of {store.names.length} left
          </span>
        </div>

        <form className="names__input" onSubmit={submit}>
          <input
            className="input"
            placeholder="Add a name"
            value={draft}
            onChange={e => setDraft(e.target.value)}
          />
          <button type="submit" className="btn btn--secondary" aria-label="Add name">＋</button>
        </form>

        <div className="side__actions">
          <button className="btn btn--ghost" onClick={() => setPasteOpen(true)}>📋 Paste list</button>
          <button
            className="btn btn--ghost"
            onClick={() => { if (confirm('Clear all names?')) store.reset([]); }}
          >Clear all</button>
        </div>

        <div className="chips" role="list">
          {store.names.length === 0 && (
            <div style={{ color: 'var(--text-subtle)', font: '400 0.8125rem var(--font-body)', padding: '6px 4px' }}>
              No names yet. Add some, or paste a list.
            </div>
          )}
          {store.names.map(name => {
            const isPicked = store.picked.some(p => p.name === name);
            return (
              <span
                key={name}
                className={'chip' + (isPicked ? ' chip--picked' : '')}
                role="listitem"
              >
                <Avatar
                  name={name}
                  photo={photos?.[name]}
                  size={22}
                  onPhoto={(url) => setPhoto && setPhoto(name, url)}
                />
                <span className="chip__name">{name}</span>
                <button
                  className="chip__x"
                  aria-label={`Remove ${name}`}
                  onClick={() => store.remove(name)}
                >×</button>
              </span>
            );
          })}
        </div>
      </div>

      <div className="settings">
        <div className="settings__row">
          <span className="settings__label">Remove winner</span>
          <button
            className={'switch' + (settings.removeWinner ? ' switch--on' : '')}
            onClick={() => setSettings(s => ({ ...s, removeWinner: !s.removeWinner }))}
            aria-pressed={settings.removeWinner}
            aria-label="Remove winner after pick"
          />
        </div>
        <div className="settings__row">
          <span className="settings__label">Sound</span>
          <button
            className={'switch' + (settings.sound ? ' switch--on' : '')}
            onClick={() => setSettings(s => ({ ...s, sound: !s.sound }))}
            aria-pressed={settings.sound}
            aria-label="Toggle sound"
          />
        </div>
      </div>

      {store.picked.length > 0 && (
        <div className="history">
          <div className="history__head">
            <span className="history__title">Winners</span>
            <button className="btn btn--ghost" style={{ padding: '2px 6px', fontSize: 12 }} onClick={store.clearPicked}>Clear</button>
          </div>
          <div className="history__list">
            {store.picked.map((p, i) => (
              <div className="history__item" key={p.ts}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="history__num">{store.picked.length - i}</span>
                  <Avatar name={p.name} photo={photos?.[p.name]} size={20} />
                  {p.name}
                </span>
                <span style={{ color: 'var(--text-subtle)', fontSize: 11 }}>
                  {new Date(p.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {pasteOpen && (
        <div className="modal" onClick={(e) => { if (e.target === e.currentTarget) setPasteOpen(false); }}>
          <div className="modal__card">
            <h3 className="modal__title">Paste a list of names</h3>
            <p style={{ margin: 0, color: 'var(--text-subtle)', font: '400 0.8125rem var(--font-body)' }}>
              One per line, or comma-separated. Duplicates are skipped.
            </p>
            <textarea
              autoFocus
              value={pasteText}
              onChange={e => setPasteText(e.target.value)}
              placeholder={"Ada\nBao\nCal,Dani,Eli"}
            />
            <div className="modal__actions">
              <button className="btn btn--secondary" onClick={() => setPasteOpen(false)}>Cancel</button>
              <button
                className="btn btn--primary"
                onClick={() => { store.addMany(pasteText); setPasteText(''); setPasteOpen(false); }}
              >Add names</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

Object.assign(window, {
  PRESETS, useNames, useSound, Confetti, NamePanel,
  Avatar, usePhotos, avatarColor, initialsFor, hashStr,
});
