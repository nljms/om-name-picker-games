import * as React from 'react';
import { Plus, ClipboardPaste, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Avatar } from '@/components/Avatar';
import { cn } from '@/lib/utils';
import type { NameStore } from '@/hooks/useNames';

export interface PickerSettings {
  sound: boolean;
  removeWinner: boolean;
}

export interface NamePanelProps {
  store: NameStore;
  settings: PickerSettings;
  setSettings: React.Dispatch<React.SetStateAction<PickerSettings>>;
  photos: Record<string, string>;
  setPhoto: (name: string, dataUrl: string) => void;
  title: string;
  subtitle: string;
}

export function NamePanel({
  store,
  settings,
  setSettings,
  photos,
  setPhoto,
  title,
  subtitle,
}: NamePanelProps) {
  const [draft, setDraft] = React.useState('');
  const [pasteOpen, setPasteOpen] = React.useState(false);
  const [pasteText, setPasteText] = React.useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    store.add(draft);
    setDraft('');
  };

  return (
    <div className="flex h-full w-[320px] shrink-0 flex-col gap-4 overflow-y-auto border-r border-border bg-card p-5">
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        <span className="inline-block h-2 w-2 rounded-full bg-[var(--brand)]" />
        <span>Ordermentum · Standup</span>
      </div>

      <div>
        <h2 className="text-xl font-bold tracking-tight">{title}</h2>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Names</span>
          <span className="text-xs text-muted-foreground tabular-nums">
            {store.remaining.length} of {store.names.length} left
          </span>
        </div>

        <form className="flex gap-2" onSubmit={submit}>
          <Input
            placeholder="Add a name"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <Button type="submit" variant="secondary" size="icon" aria-label="Add name">
            <Plus className="h-4 w-4" />
          </Button>
        </form>

        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={() => setPasteOpen(true)} className="gap-1.5">
            <ClipboardPaste className="h-3.5 w-3.5" /> Paste list
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => { if (confirm('Clear all names?')) store.reset([]); }}
            className="gap-1.5 text-muted-foreground"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear all
          </Button>
        </div>

        <div className="flex flex-wrap gap-1.5" role="list">
          {store.names.length === 0 && (
            <div className="px-1 py-2 text-xs text-muted-foreground">
              No names yet. Add some, or paste a list.
            </div>
          )}
          {store.names.map((name) => {
            const isPicked = store.picked.some((p) => p.name === name);
            return (
              <span
                key={name}
                role="listitem"
                className={cn(
                  'group inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border bg-background pl-1 pr-2 py-1 text-xs font-medium shadow-sm transition-opacity',
                  isPicked && 'opacity-40 line-through',
                )}
              >
                <Avatar
                  name={name}
                  photo={photos?.[name]}
                  size={22}
                  onPhoto={(url) => setPhoto?.(name, url)}
                />
                <span>{name}</span>
                <button
                  className="ml-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label={`Remove ${name}`}
                  onClick={() => store.remove(name)}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="remove-winner" className="text-sm">Remove winner</Label>
          <Switch
            id="remove-winner"
            checked={settings.removeWinner}
            onCheckedChange={(v) => setSettings((s) => ({ ...s, removeWinner: v }))}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="sound" className="text-sm">Sound</Label>
          <Switch
            id="sound"
            checked={settings.sound}
            onCheckedChange={(v) => setSettings((s) => ({ ...s, sound: v }))}
          />
        </div>
      </div>

      {store.picked.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Winners</span>
            <Button variant="ghost" size="sm" className="h-auto px-2 py-0.5 text-xs" onClick={store.clearPicked}>
              Clear
            </Button>
          </div>
          <div className="flex flex-col gap-1">
            {store.picked.map((p, i) => (
              <div key={p.ts} className="flex items-center justify-between rounded-md bg-muted/50 px-2 py-1.5 text-xs">
                <span className="flex items-center gap-2">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-background text-[10px] font-semibold text-muted-foreground">
                    {store.picked.length - i}
                  </span>
                  <Avatar name={p.name} photo={photos?.[p.name]} size={20} />
                  <span className="font-medium">{p.name}</span>
                </span>
                <span className="text-[10px] text-muted-foreground tabular-nums">
                  {new Date(p.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <Dialog open={pasteOpen} onOpenChange={setPasteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Paste a list of names</DialogTitle>
            <DialogDescription>One per line, or comma-separated. Duplicates are skipped.</DialogDescription>
          </DialogHeader>
          <Textarea
            autoFocus
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder={'Ada\nBao\nCal,Dani,Eli'}
            className="min-h-[160px]"
          />
          <DialogFooter>
            <Button variant="secondary" onClick={() => setPasteOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                store.addMany(pasteText);
                setPasteText('');
                setPasteOpen(false);
              }}
            >Add names</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
