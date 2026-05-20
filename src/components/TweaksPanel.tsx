import * as React from 'react';
import { Settings, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

export interface TweaksValues {
  palette: string;
  preset: string;
  suspense: number;
  confetti: boolean;
  sound: boolean;
  removeWinner: boolean;
}

export interface TweaksPanelProps {
  values: TweaksValues;
  onChange: <K extends keyof TweaksValues>(key: K, value: TweaksValues[K]) => void;
  palettes: string[];
  presets: string[];
}

export function TweaksPanel({ values, onChange, palettes, presets }: TweaksPanelProps) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <Button
        variant="outline"
        size="icon"
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-4 right-4 z-50 h-10 w-10 rounded-full shadow-md"
        aria-label="Toggle tweaks panel"
      >
        <Settings className="h-4 w-4" />
      </Button>

      {open && (
        <Card className="fixed bottom-16 right-4 z-50 w-[280px] shadow-2xl">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
            <CardTitle className="text-sm">Tweaks</CardTitle>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setOpen(false)}>
              <X className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 p-4 pt-2 text-sm">
            <Section label="Theme">
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs text-muted-foreground">Palette</Label>
                <Tabs value={values.palette} onValueChange={(v) => onChange('palette', v)}>
                  <TabsList className="grid w-full grid-cols-4 h-8 p-0.5">
                    {palettes.map((p) => (
                      <TabsTrigger key={p} value={p} className="text-[10px] px-1">{p}</TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
              </div>
            </Section>

            <Section label="Names">
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs text-muted-foreground">Preset</Label>
                <Select value={values.preset} onValueChange={(v) => onChange('preset', v)}>
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {presets.map((p) => (
                      <SelectItem key={p} value={p}>{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </Section>

            <Section label="Animation">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs text-muted-foreground">Suspense</Label>
                  <span className="text-xs tabular-nums text-muted-foreground">{values.suspense.toFixed(1)}s</span>
                </div>
                <Slider
                  value={[values.suspense]}
                  min={0.5}
                  max={6}
                  step={0.1}
                  onValueChange={(v) => onChange('suspense', v[0])}
                />
              </div>
              <Row label="Confetti">
                <Switch checked={values.confetti} onCheckedChange={(v) => onChange('confetti', v)} />
              </Row>
            </Section>

            <Section label="Defaults">
              <Row label="Sound">
                <Switch checked={values.sound} onCheckedChange={(v) => onChange('sound', v)} />
              </Row>
              <Row label="Remove winner">
                <Switch checked={values.removeWinner} onCheckedChange={(v) => onChange('removeWinner', v)} />
              </Row>
            </Section>
          </CardContent>
        </Card>
      )}
    </>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className={cn('text-[10px] font-semibold uppercase tracking-wider text-muted-foreground')}>{label}</div>
      {children}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
