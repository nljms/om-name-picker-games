import * as React from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TweaksPanel, type TweaksValues } from '@/components/TweaksPanel';
import { MagicHatPicker } from '@/pickers/MagicHat';
import { DuckRacePicker } from '@/pickers/DuckRace';
import { RPSPicker } from '@/pickers/RockPaperScissors';
import { PALETTES, PRESETS, applyPalette, type PaletteName } from '@/lib/presets';
import { useNames } from '@/hooks/useNames';
import { usePhotos } from '@/hooks/usePhotos';

type Mode = 'hat' | 'duck' | 'rps';

const DEFAULTS: TweaksValues & { mode: Mode } = {
  mode: 'hat',
  palette: 'Orange',
  preset: 'Team standup',
  suspense: 3,
  confetti: true,
  sound: true,
  removeWinner: true,
};

export default function App() {
  const [mode, setMode] = React.useState<Mode>(DEFAULTS.mode);
  const [tweaks, setTweaks] = React.useState<TweaksValues>(() => {
    const { mode: _m, ...rest } = DEFAULTS;
    return rest;
  });

  const onTweak = <K extends keyof TweaksValues>(key: K, value: TweaksValues[K]) => {
    setTweaks((t) => ({ ...t, [key]: value }));
  };

  const [settings, setSettings] = React.useState({
    sound: tweaks.sound,
    removeWinner: tweaks.removeWinner,
  });

  React.useEffect(() => {
    setSettings({ sound: tweaks.sound, removeWinner: tweaks.removeWinner });
  }, [tweaks.sound, tweaks.removeWinner]);

  React.useEffect(() => {
    applyPalette(tweaks.palette as PaletteName);
  }, [tweaks.palette]);

  const initialNames = React.useMemo(
    () => (PRESETS[tweaks.preset] || PRESETS['Team standup']).slice(),
    [tweaks.preset],
  );
  const store = useNames(initialNames);
  const { photos, setPhoto } = usePhotos();

  React.useEffect(() => {
    store.reset(initialNames);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tweaks.preset]);

  const accent = (PALETTES[tweaks.palette as PaletteName] || PALETTES.Orange).accent;
  const pickerProps = {
    store,
    photos,
    setPhoto,
    settings,
    setSettings,
    anticipation: tweaks.suspense,
    confettiOn: tweaks.confetti,
    accent,
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      {mode === 'hat' && <MagicHatPicker {...pickerProps} />}
      {mode === 'duck' && <DuckRacePicker {...pickerProps} />}
      {mode === 'rps' && <RPSPicker {...pickerProps} />}

      <div className="pointer-events-none fixed top-3 left-1/2 z-40 -translate-x-1/2">
        <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)} className="pointer-events-auto">
          <TabsList className="bg-background/80 backdrop-blur shadow-md">
            <TabsTrigger value="hat">🎩 Magic Hat</TabsTrigger>
            <TabsTrigger value="duck">🦆 Duck Race</TabsTrigger>
            <TabsTrigger value="rps">✊ Rock Paper Scissors</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <TweaksPanel
        values={tweaks}
        onChange={onTweak}
        palettes={Object.keys(PALETTES)}
        presets={Object.keys(PRESETS)}
      />
    </div>
  );
}
