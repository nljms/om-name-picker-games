// app.jsx — Magic Hat + Duck Race name picker.

const PALETTES = {
  Orange: { accent: '#E04B00', hover: '#AD3A00', bright: '#FF5500', soft: '#FFF4EE', tint: '#FFD7C2' },
  Emerald: { accent: '#0F6D1F', hover: '#0A5418', bright: '#00A31B', soft: '#EDF9F3', tint: '#BFE0C8' },
  Night:   { accent: '#3C3C6D', hover: '#232354', bright: '#5B688C', soft: '#ECF4FF', tint: '#C8C8E5' },
  Ruby:    { accent: '#A71D1D', hover: '#7A0F0F', bright: '#DD0000', soft: '#FFECEC', tint: '#F5BFBF' },
};

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "mode": "hat",
  "palette": "Orange",
  "preset": "Team standup",
  "suspense": 3,
  "confetti": true,
  "sound": true,
  "removeWinner": true
}/*EDITMODE-END*/;

function applyPalette(p) {
  const root = document.documentElement;
  root.style.setProperty('--accent', p.accent);
  root.style.setProperty('--accent-hover', p.hover);
  root.style.setProperty('--accent-bright', p.bright);
  root.style.setProperty('--accent-soft', p.soft);
  root.style.setProperty('--accent-tint', p.tint);
}

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);

  const [settings, setSettings] = React.useState({
    sound: t.sound,
    removeWinner: t.removeWinner,
  });
  React.useEffect(() => {
    setSettings({ sound: t.sound, removeWinner: t.removeWinner });
  }, [t.sound, t.removeWinner]);

  React.useEffect(() => {
    applyPalette(PALETTES[t.palette] || PALETTES.Orange);
  }, [t.palette]);

  // Hoisted store + photos so switching modes preserves names + drawn state.
  const initialNames = React.useMemo(
    () => (PRESETS[t.preset] || PRESETS["Team standup"]).slice(),
    [t.preset]
  );
  const store = useNames(initialNames);
  const { photos, setPhoto } = usePhotos();

  // Reset store when preset changes.
  React.useEffect(() => {
    store.reset(initialNames);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t.preset]);

  const accent = (PALETTES[t.palette] || PALETTES.Orange).accent;

  // Mode switcher lives in the side panel via a portal-ish approach:
  // we render a small header above the NamePanel inside each picker by
  // wrapping the picker's side panel. Simplest: pass a "topSlot" we don't
  // currently support — instead, render an overlay top bar.
  // Actual approach: render the mode tabs as a fixed top-left chip inside
  // .picker__side via DOM injection? No — cleanest: set picker__side to
  // include mode buttons via a wrapper.
  // → We just render an absolutely-positioned mode pill at the top-left.

  const Picker =
    t.mode === 'duck' ? DuckRacePicker :
    t.mode === 'rps' ? RPSPicker :
    MagicHatPicker;

  return (
    <>
      <Picker
        store={store}
        photos={photos}
        setPhoto={setPhoto}
        settings={settings}
        setSettings={setSettings}
        anticipation={t.suspense}
        confettiOn={t.confetti}
        accent={accent}
      />

      {/* Floating mode switcher — top-center */}
      <div style={{
        position: 'fixed',
        top: 12,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 100,
      }}>
        <div className="modes">
          <button
            className={'mode-btn' + (t.mode === 'hat' ? ' is-active' : '')}
            onClick={() => setTweak('mode', 'hat')}
          >🎩 Magic Hat</button>
          <button
            className={'mode-btn' + (t.mode === 'duck' ? ' is-active' : '')}
            onClick={() => setTweak('mode', 'duck')}
          >🦆 Duck Race</button>
          <button
            className={'mode-btn' + (t.mode === 'rps' ? ' is-active' : '')}
            onClick={() => setTweak('mode', 'rps')}
          >✊ Rock Paper Scissors</button>
        </div>
      </div>

      <TweaksPanel>
        <TweakSection label="Picker" />
        <TweakRadio
          label="Mode"
          value={t.mode}
          options={['hat', 'duck', 'rps']}
          onChange={(v) => setTweak('mode', v)}
        />

        <TweakSection label="Theme" />
        <TweakRadio
          label="Palette"
          value={t.palette}
          options={Object.keys(PALETTES)}
          onChange={(v) => setTweak('palette', v)}
        />

        <TweakSection label="Names" />
        <TweakSelect
          label="Preset"
          value={t.preset}
          options={Object.keys(PRESETS)}
          onChange={(v) => setTweak('preset', v)}
        />

        <TweakSection label="Animation" />
        <TweakSlider
          label="Suspense"
          value={t.suspense}
          min={0.5}
          max={6}
          step={0.1}
          unit="s"
          onChange={(v) => setTweak('suspense', v)}
        />
        <TweakToggle
          label="Confetti"
          value={t.confetti}
          onChange={(v) => setTweak('confetti', v)}
        />

        <TweakSection label="Defaults" />
        <TweakToggle
          label="Sound"
          value={t.sound}
          onChange={(v) => setTweak('sound', v)}
        />
        <TweakToggle
          label="Remove winner"
          value={t.removeWinner}
          onChange={(v) => setTweak('removeWinner', v)}
        />
      </TweaksPanel>
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
