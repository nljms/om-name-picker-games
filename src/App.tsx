import * as React from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TweaksPanel, type TweaksValues } from '@/components/TweaksPanel';
import { MagicHatPicker } from '@/pickers/MagicHat';
import { DuckRacePicker } from '@/pickers/DuckRace';
import { RPSPicker } from '@/pickers/RockPaperScissors';
import { WheelPicker } from '@/pickers/Wheel';
import { PlinkoPicker } from '@/pickers/Plinko';
import { CrystalBallPicker } from '@/pickers/CrystalBall';
import { PALETTES, PRESETS, applyPalette, type PaletteName } from '@/lib/presets';
import { useNames } from '@/hooks/useNames';
import { usePhotos } from '@/hooks/usePhotos';

type Mode = 'hat' | 'duck' | 'rps' | 'wheel' | 'plinko' | 'orb';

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
      {mode === 'wheel' && <WheelPicker {...pickerProps} />}
      {mode === 'plinko' && <PlinkoPicker {...pickerProps} />}
      {mode === 'orb' && <CrystalBallPicker {...pickerProps} />}

      <div className="pointer-events-none fixed top-3 left-1/2 z-40 -translate-x-1/2">
        <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)} className="pointer-events-auto">
          <TabsList className="bg-background/80 backdrop-blur shadow-md">
            <TabsTrigger value="hat">🎩 Hat</TabsTrigger>
            <TabsTrigger value="duck">🦆 Race</TabsTrigger>
            <TabsTrigger value="rps">✊ RPS</TabsTrigger>
            <TabsTrigger value="wheel">🎡 Wheel</TabsTrigger>
            <TabsTrigger value="plinko">🎯 Plinko</TabsTrigger>
            <TabsTrigger value="orb">🔮 Orb</TabsTrigger>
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
